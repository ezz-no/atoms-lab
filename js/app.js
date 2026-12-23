import * as catalog from './catalog.js';
import * as store from './store.js';
import * as llm from './llm.js';
import {
  uid, escapeHtml, sleep, formatRelative, formatDate, copyText, download, slugify,
} from './util.js';

const I18N = {
  en: {
    brandTag: 'idea → app',
    newApp: 'New app',
    projects: 'Projects',
    templates: 'Templates',
    about: 'How it works',
    share: 'Share',
    export: 'Export',
    heroEyebrow: 'AI APP BUILDER · RUNS IN YOUR BROWSER',
    heroTitleA: 'Ideas in.',
    heroTitleB: 'Apps out.',
    heroSub: 'Describe an app in plain language. An agent plans it, writes the code, shows a live preview and keeps iterating with you — no backend, no login. Connect your OpenCode model once and build real apps.',
    homePromptPh: 'Describe the app you want to build…',
    startBtn: 'Build app',
    tplSection: 'START FROM A TEMPLATE',
    step1Title: 'Describe',
    step1Body: 'Say what you want in your own words — app type, features, style.',
    step2Title: 'Watch the agent',
    step2Body: 'See the model call, generated files and validation checks happen live.',
    step3Title: 'Iterate & share',
    step3Body: 'Refine with follow-ups, roll back versions and share a link — all client-side.',
    homeFoot: 'Static site · localStorage persistence · powered by OpenCode / OpenAI-compatible models',
    tabChat: 'Chat',
    tabPreview: 'Preview',
    tabCode: 'Code',
    tabHistory: 'Versions',
    composerPh: 'Ask for a change… e.g. "add search", "switch to dark theme"',
    composerHint: 'Enter to send · Shift+Enter for a new line',
    previewEmptyTitle: 'Nothing to preview yet',
    previewEmptySub: 'Describe an app and the agent will build it here.',
    copy: 'Copy',
    copied: 'Copied',
    remix: 'Remix this app',
    shareErrorTitle: 'This share link looks broken',
    shareErrorSub: 'Ask for a fresh link, or head back and build your own app.',
    goHome: 'Open Atoms Lab',
    providerNone: 'Model not configured',
    providerLLM: 'Model · {model}',
    projectEmpty: 'Your apps will appear here.',
    untitled: 'Untitled app',
    agentName: 'ATOMS',
    traceTitle: 'Agent trace',
    traceRunning: 'Agent is working…',
    steps: 'steps',
    stepPrepare: 'Prepare request',
    stepModel: 'Call model',
    stepWrite: 'Write {path}',
    stepValidate: 'Validate & build preview',
    checksPassed: '{passed}/{total} checks passed',
    modelNotConfiguredShort: 'Configure a model API key in Settings first',
    modelNotConfigured: 'No model is configured yet. Open Settings → Generation engine, choose OpenCode (Volcano Engine Agent Plan) or another OpenAI-compatible provider, and paste your API key. No code is generated until a real model responds.',
    modelErrorTitle: 'The model call failed — no version was created.',
    settingsTitle: 'Settings',
    settingsDesc: 'Atoms Lab generates every app through a real model. OpenCode (Volcano Engine Agent Plan) is the default provider; any OpenAI-compatible endpoint works too. Your API key is sent directly from this browser to the endpoint you choose.',
    engineLabel: 'GENERATION ENGINE',
    providerLabel: 'Provider',
    baseUrlLabel: 'Base URL',
    modelLabel: 'Model',
    apiKeyLabel: 'API Key',
    apiKeyPh: 'paste your API key (stored locally only)',
    keyNote: 'The API key stays in this browser’s localStorage and is sent directly to the endpoint above. Make sure your provider subscription is active. For a public deployment, proxy requests server-side instead.',
    save: 'Save',
    clearKey: 'Clear key',
    saved: 'Settings saved',
    dataLabel: 'LOCAL DATA',
    dataDesc: 'Projects, versions, messages and generated files are stored in this browser’s localStorage. Export a JSON backup to move them.',
    exportBackup: 'Export backup',
    importBackup: 'Import backup',
    deleteAll: 'Delete all projects',
    deleteAllConfirm: 'Delete all projects and versions stored in this browser?',
    deleteAllDone: 'All local data cleared',
    importInvalid: 'That file is not a valid Atoms Lab backup',
    importDone: 'Backup imported',
    aboutTitle: 'How Atoms Lab works',
    aboutIntro: 'Atoms Lab is a fully client-side AI app builder. Everything below runs in your browser tab — no backend, no login, and it works when hosted as static files such as GitHub Pages.',
    aboutSteps: [
      ['Configure a model', 'Choose OpenCode (Volcano Engine Agent Plan) or any OpenAI-compatible endpoint in Settings and paste your API key. The key never leaves your browser except to that endpoint.'],
      ['Generate', 'Your prompt plus any current files are sent to the model, which returns a complete multi-file app as JSON (index.html, styles.css, app.js). Nothing is produced by templates or hardcoded rules.'],
      ['Validate', 'Returned files are checked for document structure, CSS brace balance, JavaScript syntax and external dependencies before preview.'],
      ['Preview', 'The app runs in a sandboxed iframe. Generated apps keep their own data in localStorage, so state survives reloads and new versions.'],
      ['Iterate, version & share', 'Every follow-up sends the full current files back to the model and creates a version you can switch back to. Share links encode the whole app into the URL fragment; export downloads a standalone HTML file.'],
    ],
    aboutFooter: 'Persistence: localStorage · Sharing: URL-encoded payload · Generation: OpenCode / OpenAI-compatible model API.',
    aboutClose: 'Got it',
    remixed: 'Remixed into your workspace',
    storageFull: 'Browser storage is full — export a backup and delete old projects.',
    exported: 'Exported standalone HTML',
    generationError: 'The model failed to generate an app. Check Settings for details.',
    validationWarning: 'Validation warnings: ',
    languageLabel: '中',
  },
  zh: {
    brandTag: 'idea → app',
    newApp: '新建应用',
    projects: '项目',
    templates: '模板',
    about: '工作原理',
    share: '分享',
    export: '导出',
    heroEyebrow: 'AI 应用构建器 · 全程在浏览器完成',
    heroTitleA: '说出想法，',
    heroTitleB: '应用即刻成型。',
    heroSub: '用自然语言描述你的应用，由真实大模型规划、编写代码、实时预览，并和你一起持续迭代——无需后端、无需登录。在设置里接入 OpenCode 模型即可开始。',
    homePromptPh: '描述你想做的应用，例如：一个支持标签和搜索的极简任务清单',
    startBtn: '开始生成',
    tplSection: '从模板开始',
    step1Title: '描述想法',
    step1Body: '用自己的话说明应用类型、需要的功能和喜欢的风格。',
    step2Title: '观看生成',
    step2Body: '实时查看模型调用、生成的文件与校验过程。',
    step3Title: '迭代与分享',
    step3Body: '继续对话修改、随时回退版本，还能用链接分享——全部在浏览器完成。',
    homeFoot: '纯静态站点 · localStorage 持久化 · 由 OpenCode / OpenAI 兼容模型驱动',
    tabChat: '对话',
    tabPreview: '预览',
    tabCode: '代码',
    tabHistory: '版本',
    composerPh: '继续描述修改，例如：加上搜索、换成暗色主题、优化手机端布局',
    composerHint: 'Enter 发送 · Shift+Enter 换行',
    previewEmptyTitle: '还没有可预览的内容',
    previewEmptySub: '描述一个应用，智能体会在这里生成它。',
    copy: '复制',
    copied: '已复制',
    remix: '复刻这个应用',
    shareErrorTitle: '这个分享链接似乎无法解析',
    shareErrorSub: '请向对方索要新的链接，或者返回自己动手做一个应用。',
    goHome: '打开 Atoms Lab',
    providerNone: '未配置模型',
    providerLLM: '模型 · {model}',
    projectEmpty: '你的应用会出现在这里。',
    untitled: '未命名应用',
    agentName: 'ATOMS',
    traceTitle: '智能体执行过程',
    traceRunning: '智能体正在工作…',
    steps: '步',
    stepPrepare: '准备请求',
    stepModel: '调用模型',
    stepWrite: '写入 {path}',
    stepValidate: '校验代码并构建预览',
    checksPassed: '通过 {passed}/{total} 项检查',
    modelNotConfiguredShort: '请先在设置里配置模型 API Key',
    modelNotConfigured: '还没有配置模型。请打开「设置 → 生成引擎」，选择 OpenCode（火山引擎 Agent Plan）或其他 OpenAI 兼容服务商，并填入 API Key。只有真实模型返回后才会生成应用，没有本地假生成。',
    modelErrorTitle: '模型调用失败，未生成新版本。',
    settingsTitle: '设置',
    settingsDesc: 'Atoms Lab 的每个应用都由真实大模型生成。默认服务商为 OpenCode（火山引擎 Agent Plan），也支持任意 OpenAI 兼容接口；API Key 仅从当前浏览器直连你配置的端点。',
    engineLabel: '生成引擎',
    providerLabel: '服务商',
    baseUrlLabel: '接口地址 Base URL',
    modelLabel: '模型 Model',
    apiKeyLabel: 'API Key',
    apiKeyPh: '粘贴你的 API Key（仅保存在本地）',
    keyNote: 'API Key 保存在当前浏览器的 localStorage 中，并直接发送到上方接口。请确保服务商订阅有效；公开部署时建议改走服务端代理。',
    save: '保存',
    clearKey: '清除密钥',
    saved: '设置已保存',
    dataLabel: '本地数据',
    dataDesc: '项目、版本、对话记录和生成的文件都保存在当前浏览器的 localStorage 中。可以导出 JSON 备份以便迁移。',
    exportBackup: '导出备份',
    importBackup: '导入备份',
    deleteAll: '清空所有项目',
    deleteAllConfirm: '确定清空当前浏览器中保存的所有项目与版本吗？',
    deleteAllDone: '本地数据已清空',
    importInvalid: '该文件不是有效的 Atoms Lab 备份',
    importDone: '备份已导入',
    aboutTitle: 'Atoms Lab 如何工作',
    aboutIntro: 'Atoms Lab 是一个完全运行在浏览器里的 AI 应用构建器。下面每一步都发生在你的浏览器标签页内——没有后端、无需登录，作为静态站点（如 GitHub Pages）托管即可使用。',
    aboutSteps: [
      ['配置模型', '在「设置 → 生成引擎」中选择 OpenCode（火山引擎 Agent Plan）或其他 OpenAI 兼容接口，填入 API Key。密钥只保存在本地，除目标接口外不会发往别处。'],
      ['真实生成', '把你的描述（迭代时还包括当前全部文件）发给模型，由模型返回完整的多文件应用 JSON（index.html / styles.css / app.js）。没有任何模板拼装或硬编码生成。'],
      ['代码校验', '预览前检查文档结构、CSS 花括号配对、JavaScript 语法以及是否依赖外部网络。'],
      ['实时预览', '应用运行在沙盒 iframe 中；生成的应用会把自身数据保存到 localStorage，刷新或切换版本后仍然保留。'],
      ['迭代、版本与分享', '每次追问都会把当前文件回传给模型并生成新版本，可随时回退。分享链接会把整个应用编码进 URL；导出可下载单文件 HTML。'],
    ],
    aboutFooter: '持久化：localStorage · 分享：URL 编码载荷 · 生成：OpenCode / OpenAI 兼容模型接口。',
    aboutClose: '知道了',
    remixed: '已复刻到你的工作区',
    storageFull: '浏览器存储空间已满——请导出备份并删除旧项目。',
    exported: '已导出单文件 HTML',
    generationError: '模型生成失败，请到设置中检查配置与错误信息。',
    validationWarning: '校验存在告警：',
    languageLabel: 'EN',
  },
};

const state = {
  db: store.loadDB(),
  settings: store.loadSettings(),
  uiLang: 'en',
  currentId: null,
  tab: 'preview',
  device: 'desktop',
  activeFile: 'index.html',
  previewKey: null,
  runs: new Map(),
  share: null,
  mobileView: 'chat',
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function t(key, vars) {
  const dict = I18N[state.uiLang] || I18N.en;
  let s = dict[key];
  if (s === undefined) s = I18N.en[key];
  if (s === undefined) s = key;
  if (typeof s !== 'string') return s;
  if (vars) {
    for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  }
  return s;
}

function pickLang(zh, en, lang) {
  return lang === 'zh' ? zh : en;
}

function currentProject() {
  return state.currentId ? store.getProject(state.db, state.currentId) : null;
}

function persist() {
  const ok = store.saveDB(state.db);
  if (!ok) showToast(t('storageFull'));
  return ok;
}

let toastTimer = null;
function showToast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function applyTheme(theme) {
  const mode = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', mode);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', mode === 'dark' ? '#141210' : '#f4efe6');
}

function applyStaticI18n() {
  $$('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  $$('[data-i18n-ph]').forEach((el) => {
    el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
  });
  document.documentElement.setAttribute('lang', state.uiLang === 'zh' ? 'zh-CN' : 'en');
  $('#lang-label').textContent = t('languageLabel');
  document.title = state.uiLang === 'zh' ? 'Atoms Lab — 说出想法，应用即刻成型' : 'Atoms Lab — Ideas in, apps out';
}

function renderProvider() {
  const configured = llm.llmConfigured(state.settings);
  const label = $('#provider-label');
  const dot = $('#provider-dot');
  if (configured) {
    label.textContent = t('providerLLM', { model: state.settings.llm.model });
    dot.className = 'status-dot llm';
  } else {
    label.textContent = t('providerNone');
    dot.className = 'status-dot warn';
  }
}

function renderSidebar() {
  renderProvider();
  const projects = state.db.projects.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  $('#project-count').textContent = String(projects.length);
  const list = $('#project-list');
  if (!projects.length) {
    list.innerHTML = `<div class="project-empty">${escapeHtml(t('projectEmpty'))}</div>`;
  } else {
    list.innerHTML = projects.map((p) => {
      const latest = p.versions[p.versions.length - 1];
      const color = (latest && latest.spec && latest.spec.color) || '#e2542c';
      const running = state.runs.has(p.id);
      const title = p.title || t('untitled');
      return `<div class="project-item${p.id === state.currentId ? ' on' : ''}" data-id="${p.id}">
        <span class="pi-mark" style="--pi-color:${escapeHtml(color)}">◈</span>
        <div class="pi-body" data-open="${p.id}">
          <div class="pi-title">${escapeHtml(title)}</div>
          <div class="pi-meta">${running ? '◌ ' + escapeHtml(t('traceRunning')) : 'v' + p.versions.length + ' · ' + escapeHtml(formatRelative(p.updatedAt, state.uiLang))}</div>
        </div>
        <button type="button" class="pi-del" data-del="${p.id}" aria-label="Delete">×</button>
      </div>`;
    }).join('');
  }
  $('#template-list').innerHTML = catalog.TEMPLATES.map((x) => {
    const name = x.name[state.uiLang] || x.name.en;
    const desc = x.desc[state.uiLang] || x.desc.en;
    return `<button type="button" class="template-item" data-tpl="${x.id}">
      <span class="tpl-mark" style="background:color-mix(in srgb, ${x.color} 16%, var(--card))">${x.mark}</span>
      <span class="tpl-text"><b>${escapeHtml(name)}</b><small>${escapeHtml(desc)}</small></span>
    </button>`;
  }).join('');
}

function renderTemplates() {
  $('#home-templates').innerHTML = catalog.TEMPLATES.map((x) => {
    const name = x.name[state.uiLang] || x.name.en;
    const desc = x.desc[state.uiLang] || x.desc.en;
    return `<button type="button" class="ht-card" data-tpl="${x.id}" style="--ht-color:${x.color}">
      <span class="ht-mark">${x.mark}</span>
      <span class="ht-name">${escapeHtml(name)}</span>
      <span class="ht-desc">${escapeHtml(desc)}</span>
    </button>`;
  }).join('');
}

function renderQuickPrompts() {
  const ids = ['todo', 'habit', 'expense', 'landing'];
  $('#home-quick').innerHTML = ids.map((id) => {
    const tpl = catalog.TEMPLATES.find((x) => x.id === id);
    if (!tpl) return '';
    const prompt = tpl.prompt[state.uiLang] || tpl.prompt.en;
    const label = tpl.name[state.uiLang] || tpl.name.en;
    return `<button type="button" class="quick-chip" data-quick="${escapeHtml(prompt)}">${escapeHtml(label)}</button>`;
  }).join('');
}

function closeSidebar() {
  document.body.classList.remove('sidebar-open');
}

function clearComposer() {
  const c = $('#composer-input');
  if (c) {
    c.value = '';
    c.style.height = '22px';
  }
  const send = $('#send-btn');
  if (send) send.disabled = true;
}

function navigateHome() {
  state.currentId = null;
  state.share = null;
  state.tab = 'preview';
  state.previewKey = null;
  state.mobileView = 'chat';
  clearComposer();
  history.replaceState(null, '', location.pathname + location.search);
  renderAll();
}

function selectProject(id) {
  const p = store.getProject(state.db, id);
  if (!p) return;
  state.currentId = id;
  state.share = null;
  state.tab = 'preview';
  state.activeFile = 'index.html';
  state.previewKey = null;
  state.mobileView = 'chat';
  clearComposer();
  closeSidebar();
  history.replaceState(null, '', location.pathname + location.search + '#p=' + id);
  renderAll();
}

function routeFromHash() {
  const hash = location.hash || '';
  if (hash.startsWith('#share=')) {
    openSharePayload(hash.slice(7));
    return;
  }
  state.share = null;
  if (hash.startsWith('#p=')) {
    const id = decodeURIComponent(hash.slice(3));
    if (store.getProject(state.db, id)) {
      state.currentId = id;
      state.activeFile = 'index.html';
      state.previewKey = null;
      renderAll();
      return;
    }
  }
  state.currentId = null;
  renderAll();
}

function ensureModelReady() {
  if (llm.llmConfigured(state.settings)) return true;
  showToast(t('modelNotConfiguredShort'));
  openSettingsModal();
  return false;
}

async function createAndRun(prompt) {
  if (!ensureModelReady()) return;
  const text = String(prompt || '').trim();
  if (!text) return;
  const lang = catalog.languageFromPrompt(text);
  const project = store.createProject(text, lang);
  project.title = '';
  state.db.projects.unshift(project);
  persist();
  state.currentId = project.id;
  state.share = null;
  state.tab = 'preview';
  state.activeFile = 'index.html';
  state.previewKey = null;
  state.mobileView = 'chat';
  clearComposer();
  history.replaceState(null, '', location.pathname + location.search + '#p=' + project.id);
  renderAll();
  runGeneration(project, text, { mode: 'create' });
}

function updateRunUi(project) {
  if (state.currentId === project.id) {
    renderMessages(project);
    updateBusyUi(project);
  } else {
    renderSidebar();
  }
}

async function runGeneration(project, prompt, opts) {
  if (state.runs.has(project.id)) return;
  if (!ensureModelReady()) return;
  const mode = opts.mode;
  const prevVersion = store.activeVersion(project);
  const appLang = mode === 'update' && project.lang ? project.lang : catalog.languageFromPrompt(prompt);

  store.addMessage(project, 'user', prompt, null);
  project.updatedAt = Date.now();
  persist();

  const run = { projectId: project.id, steps: [], startedAt: Date.now() };
  state.runs.set(project.id, run);
  renderSidebar();
  updateRunUi(project);

  const addStep = (id, label) => {
    const s = { id, label, detail: '', status: 'pending' };
    run.steps.push(s);
    return s;
  };
  const stepPrepare = addStep('prepare', t('stepPrepare'));
  const stepModel = addStep('model', t('stepModel'));
  const stepValidate = addStep('validate', t('stepValidate'));

  try {
    stepPrepare.status = 'running';
    updateRunUi(project);
    await sleep(120);
    stepPrepare.detail = prevVersion
      ? `${prevVersion.files.length} files · v${prevVersion.idx} sent as context`
      : `new app · ${appLang === 'zh' ? 'Chinese' : 'English'}`;
    stepPrepare.status = 'done';

    stepModel.status = 'running';
    stepModel.detail = `${state.settings.llm.model} · ${state.settings.llm.baseUrl}`;
    updateRunUi(project);
    const res = await llm.callLLM({
      settings: state.settings,
      prompt,
      prevFiles: prevVersion ? prevVersion.files : null,
      prevSummary: prevVersion ? prevVersion.summary : '',
      lang: appLang,
    });
    stepModel.detail = `${state.settings.llm.model} · ${res.files.length} files`;
    stepModel.status = 'done';
    updateRunUi(project);

    for (const f of res.files) {
      const st = {
        id: 'file-' + f.path,
        label: t('stepWrite', { path: f.path }),
        detail: `${f.content.split('\n').length} ${state.uiLang === 'zh' ? '行' : 'lines'} · ${(new Blob([f.content]).size / 1024).toFixed(1)} KB`,
        status: 'running',
      };
      run.steps.splice(run.steps.indexOf(stepValidate), 0, st);
      updateRunUi(project);
      await sleep(70);
      st.status = 'done';
      updateRunUi(project);
    }

    const validation = catalog.validateFiles(res.files);
    stepValidate.status = 'running';
    updateRunUi(project);
    await sleep(140);
    let vDetail = t('checksPassed', { passed: validation.passed, total: validation.total });
    const failed = validation.checks.filter((c) => !c.ok).map((c) => (c.label[state.uiLang] || c.label.en)).join(', ');
    if (failed) vDetail += ' · ' + failed;
    stepValidate.detail = vDetail;
    stepValidate.status = 'done';
    updateRunUi(project);

    let summary = res.summary || pickLang('已按你的要求生成最新版本，预览已同步。', 'Generated the latest version — the preview is in sync.', appLang);
    if (failed) {
      summary += '\n' + pickLang(t('validationWarning') + failed, t('validationWarning') + failed, appLang);
    }
    const version = store.appendVersion(project, {
      prompt,
      summary,
      plan: res.plan,
      files: res.files,
      spec: {
        title: res.name || '',
        lang: appLang,
        provider: state.settings.llm.provider,
        color: state.settings.llm.provider === 'opencode' ? '#e2542c' : '#2563eb',
      },
      source: 'llm',
      model: state.settings.llm.model,
    });
    if (!version.spec || !version.spec.title) project.title = prompt.trim().slice(0, 28);

    store.addMessage(project, 'agent', summary, {
      versionId: version.id,
      idx: version.idx,
      steps: run.steps.map((s) => ({ label: s.label, detail: s.detail, status: s.status })),
      plan: res.plan,
      source: 'llm',
      model: state.settings.llm.model,
    });
    state.runs.delete(project.id);
    persist();
    if (state.currentId === project.id) {
      state.tab = 'preview';
      state.previewKey = null;
      if (window.innerWidth <= 900) state.mobileView = 'preview';
      renderAll();
      const msgs = $('#messages');
      if (msgs) msgs.scrollTop = msgs.scrollHeight;
    } else {
      renderSidebar();
      renderProvider();
    }
  } catch (err) {
    stepModel.status = 'error';
    stepModel.detail = String((err && err.message) || err);
    state.runs.delete(project.id);
    store.addMessage(project, 'agent', t('modelErrorTitle') + '\n' + stepModel.detail, {
      error: true,
      steps: run.steps.map((s) => ({ label: s.label, detail: s.detail, status: s.status })),
    });
    persist();
    if (state.currentId === project.id) renderWorkspace();
    renderSidebar();
    showToast(t('generationError'));
  }
}

function inlineMd(text) {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function mdLite(text) {
  const lines = String(text || '').split('\n');
  let html = '';
  let inUl = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('- ')) {
      if (!inUl) { html += '<ul>'; inUl = true; }
      html += '<li>' + inlineMd(line.slice(2)) + '</li>';
      continue;
    }
    if (inUl) { html += '</ul>'; inUl = false; }
    if (!line) continue;
    html += '<p>' + inlineMd(line) + '</p>';
  }
  if (inUl) html += '</ul>';
  return html || '<p></p>';
}

function stepsHtml(steps) {
  return (steps || []).map((s) => {
    const icon = s.status === 'done' ? '✓' : s.status === 'error' ? '!' : s.status === 'running' ? '◌' : '·';
    return `<div class="trace-step ${s.status || 'pending'}">
      <span class="step-icon">${icon}</span>
      <div class="step-body">
        <div class="step-label">${escapeHtml(s.label)}</div>
        ${s.detail ? `<div class="step-detail">${escapeHtml(s.detail)}</div>` : ''}
      </div>
    </div>`;
  }).join('');
}

function renderAgentMessage(m) {
  const meta = m.meta || {};
  const pills = [];
  if (meta.idx) pills.push(`<span class="msg-version-pill">v${meta.idx}</span>`);
  if (meta.model) pills.push(`<span class="msg-model-pill">${escapeHtml(meta.model)}</span>`);
  let trace = '';
  if (meta.steps && meta.steps.length) {
    trace = `<details class="trace">
      <summary><span class="trace-summary-dot${meta.error ? ' error' : ''}"></span>${escapeHtml(t('traceTitle'))} · ${meta.steps.length} ${escapeHtml(t('steps'))}</summary>
      <div class="trace-steps">${stepsHtml(meta.steps)}</div>
    </details>`;
  }
  return `<div class="msg agent">
    <div class="agent-avatar">◉</div>
    <div class="agent-body">
      <div class="agent-name">${escapeHtml(t('agentName'))}</div>
      <div class="agent-text">${mdLite(m.content)}</div>
      ${pills.length ? `<div class="msg-actions">${pills.join('')}</div>` : ''}
      ${trace}
    </div>
  </div>`;
}

function renderRunBlock(run) {
  return `<div class="msg agent">
    <div class="agent-avatar">◉</div>
    <div class="agent-body">
      <div class="agent-name">${escapeHtml(t('agentName'))}</div>
      <div class="trace" style="margin-top:0">
        <div style="padding:8px 12px;font-size:11.5px;font-weight:600;color:var(--ink-2);display:flex;align-items:center;gap:7px;border-bottom:1px solid var(--line)">
          <span class="trace-summary-dot running"></span>${escapeHtml(t('traceRunning'))}
        </div>
        <div class="trace-steps">${stepsHtml(run.steps)}</div>
      </div>
    </div>
  </div>`;
}

function renderMessages(project) {
  const wrap = $('#messages');
  if (!wrap) return;
  const nearBottom = wrap.scrollHeight - wrap.scrollTop - wrap.clientHeight < 140;
  let html = '';
  for (const m of project.messages) {
    if (m.role === 'user') html += `<div class="msg user"><div class="bubble">${escapeHtml(m.content)}</div></div>`;
    else html += renderAgentMessage(m);
  }
  const run = state.runs.get(project.id);
  if (run) html += renderRunBlock(run);
  wrap.innerHTML = html;
  if (nearBottom || run) wrap.scrollTop = wrap.scrollHeight;
}

function renderChips(project, version) {
  const wrap = $('#chips');
  if (!wrap) return;
  if (!version) { wrap.innerHTML = ''; return; }
  const running = state.runs.has(project.id);
  wrap.innerHTML = catalog.suggestionsFor(project.lang || state.uiLang).map((c) =>
    `<button type="button" class="chip-btn" data-prompt="${escapeHtml(c.prompt)}" ${running ? 'disabled' : ''}>${escapeHtml(c.label)}</button>`
  ).join('');
}

function updateBusyUi(project) {
  const running = state.runs.has(project.id);
  const input = $('#composer-input');
  const send = $('#send-btn');
  if (send) send.disabled = running || !input.value.trim();
  $$('.chip-btn').forEach((b) => { b.disabled = running; });
  if (input) input.setAttribute('aria-busy', running ? 'true' : 'false');
}

function autoGrow(el) {
  el.style.height = 'auto';
  el.style.height = Math.max(22, Math.min(el.scrollHeight, 120)) + 'px';
}

function renderPreview(project, version) {
  const frame = $('#preview-frame');
  const empty = $('#preview-empty');
  const bf = $('#browser-frame');
  const url = $('#preview-url');
  if (!version) {
    bf.hidden = true;
    empty.hidden = false;
    url.textContent = 'atomslab.app / preview';
    state.previewKey = null;
    return;
  }
  empty.hidden = true;
  bf.hidden = false;
  bf.classList.toggle('phone', state.device === 'phone');
  url.textContent = 'atomslab.app / ' + slugify(project.title || 'app') + '-v' + version.idx;
  if (state.previewKey !== version.id) {
    state.previewKey = version.id;
    try {
      frame.srcdoc = catalog.combineFiles(version.files);
    } catch (err) {
      frame.srcdoc = '<!doctype html><html><body style="font-family:sans-serif;padding:24px">Preview failed to build.</body></html>';
    }
  }
}

function highlightLine(line, lang) {
  let patterns;
  if (lang === 'html') {
    patterns = [
      ['com', /<!--[\s\S]*?-->/],
      ['tag', /<\/?[a-zA-Z][^>]*?>/],
      ['str', /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/],
    ];
  } else if (lang === 'css') {
    patterns = [
      ['com', /\/\*[\s\S]*?\*\//],
      ['str', /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/],
      ['key', /@[a-zA-Z-]+|#[0-9a-fA-F]{3,8}\b/],
      ['prop', /[-a-zA-Z]+(?=\s*:)/],
      ['num', /\b\d+(?:\.\d+)?(?:px|rem|em|%|s|ms|vh|vw|fr|deg)?\b/],
    ];
  } else {
    patterns = [
      ['com', /\/\/[^\n]*|\/\*[\s\S]*?\*\//],
      ['str', /`(?:\\[\s\S]|[^`\\])*`|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/],
      ['key', /\b(?:const|let|var|function|return|if|else|for|while|new|try|catch|finally|true|false|null|undefined|typeof|instanceof|in|of|class|extends|this|switch|case|break|continue|throw|await|async|delete|void|do)\b/],
      ['num', /\b\d+(?:\.\d+)?\b/],
    ];
  }
  const re = new RegExp(patterns.map((p) => '(' + p[1].source + ')').join('|'), 'g');
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(line))) {
    out += escapeHtml(line.slice(last, m.index));
    let gi = -1;
    for (let i = 1; i < m.length; i++) {
      if (m[i] !== undefined) { gi = i - 1; break; }
    }
    out += gi >= 0 ? '<span class="tok-' + patterns[gi][0] + '">' + escapeHtml(m[0]) + '</span>' : escapeHtml(m[0]);
    last = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  out += escapeHtml(line.slice(last));
  return out;
}

function highlightLines(code, path) {
  const ext = String(path || '').split('.').pop().toLowerCase();
  const lang = ext === 'html' || ext === 'htm' ? 'html' : ext === 'css' ? 'css' : 'js';
  return String(code || '').split('\n')
    .map((line) => '<div class="code-line"><code>' + (line ? highlightLine(line, lang) : '') + '</code></div>')
    .join('');
}

function renderCode(project, version) {
  const tabsEl = $('#file-tabs');
  const codeEl = $('#code-view code');
  if (!tabsEl || !codeEl) return;
  if (!version || !version.files.length) {
    tabsEl.innerHTML = '';
    codeEl.innerHTML = '';
    return;
  }
  const files = version.files;
  const current = files.find((f) => f.path === state.activeFile) || files[0];
  state.activeFile = current.path;
  tabsEl.innerHTML = files.map((f) => `<button type="button" class="file-tab${f.path === current.path ? ' on' : ''}" data-file="${escapeHtml(f.path)}">${escapeHtml(f.path)}</button>`).join('');
  codeEl.innerHTML = highlightLines(current.content, current.path);
  const view = $('#code-view');
  if (view) view.scrollTop = 0;
}

function renderHistory(project) {
  const wrap = $('#version-list');
  if (!wrap) return;
  const versions = project.versions.slice().reverse();
  if (!versions.length) {
    wrap.innerHTML = `<div class="ver-empty">${escapeHtml(pickLang('还没有版本。发送一条描述开始吧。', 'No versions yet.', state.uiLang))}</div>`;
    return;
  }
  wrap.innerHTML = versions.map((v) => {
    const active = v.id === project.activeVersionId;
    return `<div class="version-item${active ? ' active' : ''}">
      <div class="ver-idx">v${v.idx}</div>
      <div class="version-body">
        <div class="ver-title">
          <span>${escapeHtml(t('versionN', { n: v.idx }))}</span>
          ${active ? `<span class="badge">${escapeHtml(t('current'))}</span>` : ''}
        </div>
        <div class="ver-prompt">${escapeHtml(v.prompt || '')}</div>
        ${v.summary ? `<div class="ver-summary">${escapeHtml(v.summary)}</div>` : ''}
        <div class="ver-meta">
          <span>${escapeHtml(formatDate(v.createdAt, state.uiLang))}</span>
          <span>${escapeHtml(v.model || 'LLM')}</span>
          <span>${v.files.length} files</span>
        </div>
      </div>
      <div class="ver-actions">
        <button type="button" class="btn sm${active ? '' : ' primary'}" data-version="${v.id}" ${active ? 'disabled' : ''}>${escapeHtml(active ? t('current') : t('useVersion'))}</button>
      </div>
    </div>`;
  }).join('');
}

function renderStage(project, version) {
  $('#ver-count').textContent = String(project.versions.length);
  $$('.tab').forEach((b) => b.classList.toggle('on', b.getAttribute('data-tab') === state.tab));
  ['preview', 'code', 'history'].forEach((name) => {
    const panel = $('#panel-' + name);
    if (panel) panel.hidden = state.tab !== name;
  });
  $('#device-desktop').classList.toggle('on', state.device === 'desktop');
  $('#device-phone').classList.toggle('on', state.device === 'phone');
  renderPreview(project, version);
  renderCode(project, version);
  renderHistory(project);
}

function renderWorkspace() {
  const project = currentProject();
  if (!project) return;
  document.title = (project.title || t('untitled')) + ' — Atoms Lab';
  $('#top-project-title').textContent = project.title || t('untitled');
  const version = store.activeVersion(project);
  const badge = $('#top-badge');
  if (version) {
    badge.hidden = false;
    badge.textContent = 'v' + version.idx + (version.model ? ' · ' + String(version.model).slice(0, 26) : '');
  } else {
    badge.hidden = true;
  }
  $('#share-btn').hidden = !version;
  $('#export-btn').hidden = !version;
  const ws = $('#workspace');
  ws.dataset.mobileView = state.mobileView;
  $$('.mobile-tabs .mtab').forEach((b) => b.classList.toggle('on', b.getAttribute('data-mview') === state.mobileView));
  renderMessages(project);
  renderChips(project, version);
  renderStage(project, version);
  updateBusyUi(project);
}

function renderAll() {
  applyStaticI18n();
  applyTheme(state.settings.theme);
  renderSidebar();
  const project = currentProject();
  const sharing = !!state.share;
  $('#share-view').hidden = !sharing;
  $('#home').hidden = !!project || sharing;
  $('#workspace').hidden = !project || sharing;
  if (sharing) {
    $('#top-project-title').textContent = 'Atoms Lab';
    $('#top-badge').hidden = true;
    $('#share-btn').hidden = true;
    $('#export-btn').hidden = true;
    return;
  }
  if (project) {
    renderWorkspace();
  } else {
    document.title = state.uiLang === 'zh' ? 'Atoms Lab — 说出想法，应用即刻成型' : 'Atoms Lab — Ideas in, apps out';
    $('#top-project-title').textContent = 'Atoms Lab';
    $('#top-badge').hidden = true;
    $('#share-btn').hidden = true;
    $('#export-btn').hidden = true;
    renderTemplates();
    renderQuickPrompts();
  }
}

function openModal(html) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-overlay" data-overlay><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const overlay = root.querySelector('[data-overlay]');
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeModal(); });
  root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  const focusable = root.querySelector('input,select,textarea,button');
  if (focusable) setTimeout(() => { try { focusable.focus(); } catch (e) {} }, 30);
}

function closeModal() {
  const root = $('#modal-root');
  if (root) root.innerHTML = '';
}

function openAboutModal() {
  const steps = t('aboutSteps') || [];
  const html = `
    <div class="modal-head">
      <h2>${escapeHtml(t('aboutTitle'))}</h2>
      <button type="button" class="icon-btn" data-close aria-label="Close">×</button>
    </div>
    <p class="modal-desc">${escapeHtml(t('aboutIntro'))}</p>
    <div class="about-diagram">
      <span>Prompt</span><em>→</em><span>Model</span><em>→</em><span>Files</span><em>→</em><span>Validate</span><em>→</em><span>Preview</span><em>→</em><span>Version</span><em>→</em><span>Share</span>
    </div>
    <ol class="about-list">
      ${steps.map((s) => `<li><b>${escapeHtml(s[0])}</b> — ${escapeHtml(s[1])}</li>`).join('')}
    </ol>
    <p class="modal-desc" style="margin-bottom:0">${escapeHtml(t('aboutFooter'))}</p>
    <div class="modal-actions"><button type="button" class="btn primary" data-close>${escapeHtml(t('aboutClose'))}</button></div>
  `;
  openModal(html);
}

function guessProvider(baseUrl) {
  const b = String(baseUrl || '');
  if (b.indexOf('volces.com') !== -1 || b.indexOf('api/plan/v3') !== -1) return 'opencode';
  if (b.indexOf('deepseek') !== -1) return 'deepseek';
  if (b.indexOf('openrouter') !== -1) return 'openrouter';
  if (b.indexOf('api.openai.com') !== -1) return 'openai';
  return 'custom';
}

function openSettingsModal() {
  const cfg = state.settings.llm || {};
  const provider = cfg.provider || (cfg.apiKey ? guessProvider(cfg.baseUrl) : 'opencode');
  const options = Object.keys(llm.PROVIDERS).map((id) => {
    const p = llm.PROVIDERS[id];
    const name = p.name[state.uiLang] || p.name.en;
    return `<option value="${id}"${provider === id ? ' selected' : ''}>${escapeHtml(name)}</option>`;
  }).join('');
  const html = `
    <div class="modal-head">
      <h2>${escapeHtml(t('settingsTitle'))}</h2>
      <button type="button" class="icon-btn" data-close aria-label="Close">×</button>
    </div>
    <p class="modal-desc">${escapeHtml(t('settingsDesc'))}</p>
    <div class="modal-label">${escapeHtml(t('engineLabel'))}</div>
    <label class="field">${escapeHtml(t('providerLabel'))}
      <select id="set-provider" class="input">${options}</select>
    </label>
    <div class="settings-grid">
      <label class="field">${escapeHtml(t('baseUrlLabel'))}
        <input id="set-base" class="input" placeholder="https://ark.cn-beijing.volces.com/api/plan/v3" value="${escapeHtml(cfg.baseUrl || '')}" autocomplete="off">
      </label>
      <label class="field">${escapeHtml(t('modelLabel'))}
        <input id="set-model" class="input" list="model-presets" placeholder="deepseek-v4-1-flash" value="${escapeHtml(cfg.model || '')}" autocomplete="off">
        <datalist id="model-presets"></datalist>
      </label>
    </div>
    <label class="field">${escapeHtml(t('apiKeyLabel'))}
      <input id="set-key" class="input" type="password" placeholder="${escapeHtml(t('apiKeyPh'))}" value="${escapeHtml(cfg.apiKey || '')}" autocomplete="off">
    </label>
    <span class="key-note">${escapeHtml(t('keyNote'))}</span>
    <div class="modal-actions">
      <button type="button" id="set-clear" class="btn ghost">${escapeHtml(t('clearKey'))}</button>
      <button type="button" id="set-save" class="btn primary">${escapeHtml(t('save'))}</button>
    </div>
    <hr class="divider" style="border:0;border-top:1px solid var(--line);margin:18px 0 12px">
    <div class="modal-label">${escapeHtml(t('dataLabel'))}</div>
    <p class="modal-desc">${escapeHtml(t('dataDesc'))}</p>
    <div class="modal-actions" style="justify-content:flex-start;margin-top:10px">
      <button type="button" id="data-export" class="btn sm">${escapeHtml(t('exportBackup'))}</button>
      <button type="button" id="data-import" class="btn sm">${escapeHtml(t('importBackup'))}</button>
      <button type="button" id="data-wipe" class="btn sm danger">${escapeHtml(t('deleteAll'))}</button>
    </div>
  `;
  openModal(html);

  const providerSel = $('#set-provider');
  const baseEl = $('#set-base');
  const modelEl = $('#set-model');
  const keyEl = $('#set-key');
  const datalist = $('#model-presets');

  function applyProvider(p, resetFields) {
    const preset = llm.PROVIDERS[p] || llm.PROVIDERS.custom;
    datalist.innerHTML = preset.models.map((m) => `<option value="${escapeHtml(m)}"></option>`).join('');
    if (p === 'custom') return;
    if (resetFields) {
      baseEl.value = preset.baseUrl;
      modelEl.value = preset.model;
    }
  }
  applyProvider(provider, false);
  providerSel.addEventListener('change', () => applyProvider(providerSel.value, true));
  $('#set-clear').addEventListener('click', () => { keyEl.value = ''; });
  $('#set-save').addEventListener('click', () => {
    state.settings.llm = {
      provider: providerSel.value,
      baseUrl: baseEl.value.trim(),
      model: modelEl.value.trim(),
      apiKey: keyEl.value.trim(),
    };
    store.saveSettings(state.settings);
    closeModal();
    renderProvider();
    const project = currentProject();
    if (project) renderChips(project, store.activeVersion(project));
    showToast(t('saved'));
  });
  $('#data-export').addEventListener('click', () => {
    download('atomslab-backup.json', JSON.stringify(state.db, null, 2), 'application/json');
  });
  $('#data-import').addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const obj = JSON.parse(String(reader.result || ''));
          const list = Array.isArray(obj) ? obj : (obj && Array.isArray(obj.projects) ? obj.projects : null);
          if (!list) throw new Error('bad');
          let added = 0;
          for (const p of list) {
            if (!p || !p.id || !Array.isArray(p.versions) || !Array.isArray(p.messages)) continue;
            if (store.getProject(state.db, p.id)) continue;
            state.db.projects.push(p);
            added++;
          }
          if (!added) throw new Error('empty');
          persist();
          renderAll();
          showToast(t('importDone'));
        } catch (err) {
          showToast(t('importInvalid'));
        }
      };
      reader.readAsText(file);
    };
    input.click();
  });
  $('#data-wipe').addEventListener('click', () => {
    if (!window.confirm(t('deleteAllConfirm'))) return;
    state.db = { version: 1, projects: [] };
    persist();
    state.currentId = null;
    closeModal();
    history.replaceState(null, '', location.pathname + location.search);
    renderAll();
    showToast(t('deleteAllDone'));
  });
}

async function openShareModal() {
  const project = currentProject();
  if (!project) return;
  const version = store.activeVersion(project);
  if (!version) return;
  openModal(`
    <div class="modal-head">
      <h2>${escapeHtml(t('shareModalTitle'))}</h2>
      <button type="button" class="icon-btn" data-close aria-label="Close">×</button>
    </div>
    <p class="modal-desc">${escapeHtml(t('shareModalDesc'))}</p>
    <div id="share-modal-body">
      <div class="share-preview-mini">
        <div class="share-dots"><i></i><i></i><i></i></div>
        <span class="share-status" style="padding:0">${escapeHtml(t('sharePacking'))}</span>
      </div>
    </div>
  `);
  try {
    const payload = await store.encodeShare(project, version);
    const base = location.href.split('#')[0];
    const url = base + '#share=' + payload;
    const body = $('#share-modal-body');
    if (!body) return;
    body.innerHTML = `
      <div class="modal-label">${escapeHtml(t('shareLinkLabel'))}</div>
      <div class="share-link-row">
        <input id="share-url-input" class="input" readonly value="${escapeHtml(url)}">
      </div>
      <div class="modal-actions">
        <button type="button" id="share-copy-btn" class="btn primary">${escapeHtml(t('copyLink'))}</button>
        <button type="button" id="share-open-btn" class="btn">${escapeHtml(t('openLink'))}</button>
      </div>
    `;
    $('#share-copy-btn').addEventListener('click', async () => {
      await copyText(url);
      showToast(t('linkCopied'));
    });
    $('#share-open-btn').addEventListener('click', () => window.open(url, '_blank', 'noopener'));
    const input = $('#share-url-input');
    if (input) input.addEventListener('focus', () => input.select());
  } catch (err) {
    const body = $('#share-modal-body');
    if (body) body.innerHTML = `<div class="share-status">${escapeHtml(String((err && err.message) || err))}</div>`;
  }
}

async function openSharePayload(payload) {
  state.currentId = null;
  state.share = { loading: true };
  renderAll();
  $('#share-frame').hidden = true;
  $('#share-error').hidden = true;
  $('#share-remix-btn').hidden = true;
  $('#share-title').textContent = 'Shared app';
  try {
    const data = await store.decodeShare(payload);
    state.share = { data };
    $('#share-title').textContent = data.title || t('untitled');
    $('#share-frame').srcdoc = catalog.combineFiles(data.files);
    $('#share-frame').hidden = false;
    $('#share-remix-btn').hidden = false;
  } catch (err) {
    state.share = { error: true };
    $('#share-error').hidden = false;
    $('#share-error').querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    const homeBtn = $('#share-home-btn');
    if (homeBtn) homeBtn.textContent = t('goHome');
  }
}

function remixCurrentShare() {
  const data = state.share && state.share.data;
  if (!data) return;
  const lang = (data.spec && data.spec.lang) || catalog.languageFromPrompt(data.title || '');
  const project = store.createProject(data.title || 'Remixed app', lang);
  const spec = data.spec && typeof data.spec === 'object' ? Object.assign({}, data.spec) : { title: data.title || '', lang };
  spec.title = data.title || spec.title;
  const version = store.appendVersion(project, {
    prompt: data.title || '',
    summary: data.summary || '',
    plan: [],
    files: data.files,
    spec,
    source: 'remix',
    model: 'Shared app',
  });
  store.addMessage(project, 'agent', data.summary || pickLang('已从分享链接复刻该应用。', 'Remixed from a shared link.', lang), {
    versionId: version.id, idx: 1, steps: [], plan: [], source: 'remix', model: 'Shared app',
  });
  project.title = spec.title;
  state.db.projects.unshift(project);
  persist();
  state.share = null;
  state.currentId = project.id;
  state.tab = 'preview';
  state.activeFile = 'index.html';
  state.previewKey = null;
  state.mobileView = 'preview';
  history.replaceState(null, '', location.pathname + location.search + '#p=' + project.id);
  renderAll();
  showToast(t('remixed'));
}

function bindEvents() {
  $('#brand-btn').addEventListener('click', navigateHome);

  $('#new-project-btn').addEventListener('click', () => {
    closeSidebar();
    navigateHome();
    const input = $('#home-input');
    if (input) setTimeout(() => input.focus(), 40);
  });
  $('#menu-btn').addEventListener('click', () => document.body.classList.add('sidebar-open'));
  $('#sidebar-close').addEventListener('click', closeSidebar);
  $('#scrim').addEventListener('click', closeSidebar);

  $('#project-list').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const id = del.getAttribute('data-del');
      if (!window.confirm(t('deleteProjectConfirm'))) return;
      store.deleteProject(state.db, id);
      persist();
      if (state.currentId === id) {
        state.currentId = null;
        state.share = null;
        history.replaceState(null, '', location.pathname + location.search);
      }
      renderAll();
      showToast(t('projectDeleted'));
      return;
    }
    const open = e.target.closest('[data-open]');
    if (open) selectProject(open.getAttribute('data-open'));
  });

  function onTemplateClick(e) {
    const btn = e.target.closest('[data-tpl]');
    if (!btn) return;
    const tpl = catalog.TEMPLATES.find((x) => x.id === btn.getAttribute('data-tpl'));
    if (!tpl) return;
    closeSidebar();
    createAndRun(tpl.prompt[state.uiLang] || tpl.prompt.en);
  }
  $('#template-list').addEventListener('click', onTemplateClick);
  $('#home-templates').addEventListener('click', onTemplateClick);

  $('#settings-btn').addEventListener('click', openSettingsModal);
  $('#about-btn').addEventListener('click', openAboutModal);

  $('#theme-btn').addEventListener('click', () => {
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    store.saveSettings(state.settings);
    applyTheme(state.settings.theme);
  });
  $('#lang-btn').addEventListener('click', () => {
    state.uiLang = state.uiLang === 'zh' ? 'en' : 'zh';
    state.settings.uiLang = state.uiLang;
    store.saveSettings(state.settings);
    renderAll();
  });

  const homeInput = $('#home-input');
  const homeSubmit = () => {
    const val = homeInput.value.trim();
    if (!val) { homeInput.focus(); return; }
    homeInput.value = '';
    homeInput.style.height = '';
    createAndRun(val);
  };
  $('#home-submit').addEventListener('click', homeSubmit);
  homeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); homeSubmit(); }
  });
  homeInput.addEventListener('input', () => autoGrow(homeInput));
  $('#home-quick').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-quick]');
    if (!btn) return;
    homeInput.value = btn.getAttribute('data-quick');
    autoGrow(homeInput);
    homeInput.focus();
  });

  const composer = $('#composer-input');
  const sendBtn = $('#send-btn');
  function submitChat() {
    const project = currentProject();
    if (!project || state.runs.has(project.id)) return;
    const text = composer.value.trim();
    if (!text) return;
    composer.value = '';
    autoGrow(composer);
    sendBtn.disabled = true;
    runGeneration(project, text, { mode: 'update' });
  }
  sendBtn.addEventListener('click', submitChat);
  composer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submitChat(); }
  });
  composer.addEventListener('input', () => {
    autoGrow(composer);
    const project = currentProject();
    sendBtn.disabled = (project ? state.runs.has(project.id) : false) || !composer.value.trim();
  });
  $('#chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-prompt]');
    if (!btn || btn.disabled) return;
    const project = currentProject();
    if (!project || state.runs.has(project.id)) return;
    runGeneration(project, btn.getAttribute('data-prompt'), { mode: 'update' });
  });

  $$('.mobile-tabs .mtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mobileView = btn.getAttribute('data-mview');
      $('#workspace').dataset.mobileView = state.mobileView;
      $$('.mobile-tabs .mtab').forEach((b) => b.classList.toggle('on', b === btn));
    });
  });

  $$('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.getAttribute('data-tab');
      const project = currentProject();
      if (project) renderStage(project, store.activeVersion(project));
    });
  });
  $('#device-desktop').addEventListener('click', () => {
    state.device = 'desktop';
    const project = currentProject();
    if (project) renderStage(project, store.activeVersion(project));
  });
  $('#device-phone').addEventListener('click', () => {
    state.device = 'phone';
    const project = currentProject();
    if (project) renderStage(project, store.activeVersion(project));
  });
  $('#reload-btn').addEventListener('click', () => {
    const project = currentProject();
    const version = project && store.activeVersion(project);
    if (!version) return;
    state.previewKey = null;
    renderPreview(project, version);
    showToast('Preview reloaded');
  });
  $('#open-btn').addEventListener('click', () => {
    const project = currentProject();
    const version = project && store.activeVersion(project);
    if (!version) return;
    const blob = new Blob([catalog.combineFiles(version.files)], { type: 'text/html;charset=utf-8' });
    window.open(URL.createObjectURL(blob), '_blank', 'noopener');
  });

  $('#file-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-file]');
    if (!btn) return;
    state.activeFile = btn.getAttribute('data-file');
    const project = currentProject();
    if (project) renderCode(project, store.activeVersion(project));
  });
  $('#copy-code-btn').addEventListener('click', async () => {
    const project = currentProject();
    const version = project && store.activeVersion(project);
    if (!version) return;
    const current = version.files.find((f) => f.path === state.activeFile) || version.files[0];
    if (!current) return;
    await copyText(current.content);
    showToast(t('copied'));
    const btn = $('#copy-code-btn');
    btn.textContent = t('copied');
    setTimeout(() => { btn.textContent = t('copy'); }, 1400);
  });

  $('#version-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-version]');
    if (!btn || btn.disabled) return;
    const project = currentProject();
    if (!project) return;
    if (!store.restoreVersion(project, btn.getAttribute('data-version'))) return;
    persist();
    state.tab = 'preview';
    state.previewKey = null;
    state.activeFile = 'index.html';
    renderWorkspace();
    const v = store.activeVersion(project);
    if (v) showToast(t('versionRestored', { n: v.idx }));
  });

  $('#share-btn').addEventListener('click', openShareModal);
  $('#export-btn').addEventListener('click', () => {
    const project = currentProject();
    const version = project && store.activeVersion(project);
    if (!version) return;
    download(slugify(project.title || 'app') + '.html', catalog.combineFiles(version.files), 'text/html;charset=utf-8');
    showToast(t('exported'));
  });

  $('#share-remix-btn').addEventListener('click', remixCurrentShare);
  $('#share-home-btn').addEventListener('click', () => {
    state.share = null;
    history.replaceState(null, '', location.pathname + location.search);
    renderAll();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if ($('#modal-root').innerHTML) closeModal();
      else closeSidebar();
    }
  });
  window.addEventListener('hashchange', routeFromHash);
}

function init() {
  state.uiLang = state.settings.uiLang || (String(navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en');
  applyTheme(state.settings.theme);
  applyStaticI18n();
  renderTemplates();
  renderQuickPrompts();
  renderSidebar();
  bindEvents();
  routeFromHash();
}

init();
