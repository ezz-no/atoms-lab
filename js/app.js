import * as catalog from './catalog.js';
import * as store from './store.js';
import * as llm from './llm.js';
import * as agent from './agent.js';
import * as runtime from './runtime.js';
import * as messages from './messages.js';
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
    heroSub: 'Describe an app in plain language. The Atoms server agent plans it, writes the code, shows a live preview and keeps iterating with you — no setup, no login, no API key required. Prefer your own model? Switch to BYOK in Settings.',
    homePromptPh: 'Describe the app you want to build…',
    startBtn: 'Build app',
    tplSection: 'START FROM A TEMPLATE',
    step1Title: 'Describe',
    step1Body: 'Say what you want in your own words — app type, features, style.',
    step2Title: 'Watch the agent',
    step2Body: 'Watch each model round, tool call (write files, validate) and check happen live.',
    step3Title: 'Iterate & share',
    step3Body: 'Refine with follow-ups, roll back versions and share a link — all client-side.',
    homeFoot: 'Static site · localStorage persistence · default: Atoms server agent · optional: bring-your-own model key',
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
    providerServer: 'Server · Atoms',
    modeLabel: 'GENERATION MODE',
    modeServer: 'Server (default, no API key)',
    modeByok: 'Bring your own model key (BYOK)',
    modeServerDesc: 'Anonymous Atoms server generation. Evaluators do not need an API key; the server-side agent builds, validates and returns a self-contained preview.',
    modeByokDesc: 'Call an OpenAI-compatible model directly from this browser with your own API key.',
    serverEndpointLabel: 'Server endpoint',
    serverEndpointNote: 'No API key required. Keep the default endpoint or point it at a compatible Atoms server.',
    stepToolServer: 'Server tool call',
    projectEmpty: 'Your apps will appear here.',
    untitled: 'Untitled app',
    agentName: 'ATOMS',
    traceTitle: 'Agent trace',
    traceRunning: 'Agent is working…',
    steps: 'steps',
    stepPrepare: 'Prepare request',
    stepModelRound: 'Call model · round {n}',
    stepModelWaiting: '{model} · waiting {sec}s',
    stepModelReply: '{model} · {calls} tool call(s)',
    stepModelFinal: '{model} · final reply',
    stepWrite: 'Write {path}',
    stepDelete: 'Delete {path}',
    stepToolValidate: 'Run validate_app',
    stepToolCall: 'Call tool {name}',
    stepToolFailed: 'Tool returned an error',
    stepValidate: 'Validate & build preview',
    cancel: 'Cancel',
    cancelled: 'Generation cancelled — no version was created.',
    checksPassed: '{passed}/{total} checks passed',
    modelNotConfiguredShort: 'Configure a generation mode in Settings first',
    modelNotConfigured: 'No generation mode is configured yet. Open Settings → Generation mode, enable the default Server mode (no API key needed), or choose Bring your own key and fill in a provider.',
    modelErrorTitle: 'The model call failed — no version was created.',
    settingsTitle: 'Settings',
    settingsDesc: 'By default Atoms Lab generates apps through the Atoms server agent — no API key is needed. You can switch to a browser-side OpenAI-compatible model with your own API key below.',
    engineLabel: 'MODEL PROVIDER (BYOK)',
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
    aboutIntro: 'Atoms Lab is a static AI app builder. By default it calls the Atoms server agent with no API key; you can also switch to a browser-side model in Settings. Projects, versions and previews stay in your browser.',
    aboutSteps: [
      ['Generation mode', 'Server mode is the default and needs no API key: requests go to the Atoms anonymous endpoint and the server-side agent returns the app files plus a self-contained preview. You can switch to BYOK and use any OpenAI-compatible endpoint instead.'],
      ['Agent loop', 'Each turn sends the recent conversation plus the current workspace to the model with three tools: write_file, delete_file and validate_app. The model edits files through tool calls, runs validation, fixes failures and then replies with a summary — instead of returning one JSON blob.'],
      ['Validate', 'Server runs report their own validation result; local BYOK runs validate HTML structure, CSS brace balance, JavaScript syntax and external dependencies before preview.'],
      ['Isolated runtime', 'Each server-generated app runs in its own backend container with --network=none, read-only rootfs and strict resource limits. The preview iframe has an opaque origin (no allow-same-origin); app state is persisted per app via the sandbox KV endpoint.'],
      ['Iterate, version & share', 'Follow-ups carry the last 12 text messages and the current files as context, so the agent modifies the existing app. Each completed turn creates an immutable version; share links encode the whole app into the URL fragment and export downloads a standalone HTML file.'],
    ],
    aboutFooter: 'Persistence: localStorage · Sharing: URL-encoded payload (degrades when oversized) · Generation: Atoms server agent / BYOK model API.',
    aboutClose: 'Got it',
    remixed: 'Remixed into your workspace',
    storageFull: 'Browser storage is full — export a backup and delete old projects.',
    storageDegraded: 'Browser storage was full — older preview snapshots were trimmed; the current version is safe.',
    shareDegraded: 'Shared without the inline runtime — the preview may be incomplete. Regenerate the app to restore the full preview.',
    remixDegraded: 'Remixed without the inline runtime. Regenerate the app to restore the full preview.',
    exported: 'Exported standalone HTML',
    generationError: 'The model failed to generate an app. Check Settings for details.',
    validationWarning: 'Validation warnings: ',
    gallery: 'Gallery',
    galleryTag: 'Public apps',
    galleryEyebrow: 'PUBLIC GALLERY',
    galleryTitle: 'Gallery',
    gallerySub: 'Apps generated on the Atoms server, visible to everyone. Open one to preview it, or remix it into your own workspace.',
    galleryRefresh: 'Refresh',
    galleryLoading: 'Loading public apps…',
    galleryEmpty: 'No public apps yet — generate one and it will appear here.',
    galleryDisabled: 'The public gallery is currently disabled on the server.',
    galleryError: 'Could not load the gallery. Please retry.',
    galleryLoadMore: 'Load more',
    galleryBack: 'Back',
    galleryRemix: 'Remix into my projects',
    galleryDetailLoading: 'Loading preview…',
    galleryDetailMissing: 'This app does not exist or was removed.',
    galleryDetailError: 'Could not load this app preview.',
    galleryRemixed: 'Remixed into your projects',
    galleryRemixFailed: 'Could not remix this app.',
    galleryPass: 'pass',
    galleryFail: 'fail',
    galleryUnknown: 'unverified',
    galleryPreview: 'preview',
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
    heroSub: '用自然语言描述你的应用，由 Atoms 服务端智能体规划、编写代码、实时预览，并和你一起持续迭代——无需配置、无需登录，评估者无需提供 API Key。也可以随时在设置里改用自带模型 Key。',
    homePromptPh: '描述你想做的应用，例如：一个支持标签和搜索的极简任务清单',
    startBtn: '开始生成',
    tplSection: '从模板开始',
    step1Title: '描述想法',
    step1Body: '用自己的话说明应用类型、需要的功能和喜欢的风格。',
    step2Title: '观看生成',
    step2Body: '实时查看每一轮模型调用、工具执行（写文件、校验）与检查过程。',
    step3Title: '迭代与分享',
    step3Body: '继续对话修改、随时回退版本，还能用链接分享——全部在浏览器完成。',
    homeFoot: '纯静态站点 · localStorage 持久化 · 默认走 Atoms 服务端智能体 · 可选自带模型 Key',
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
    providerServer: '服务端 · Atoms',
    modeLabel: '生成方式',
    modeServer: '服务端（默认，无需 Key）',
    modeByok: '自带模型 Key（BYOK）',
    modeServerDesc: '走 Atoms 服务端匿名接口生成，评估者无需提供 API Key。服务端智能体负责生成、校验并返回自包含预览。',
    modeByokDesc: '使用你自己的 API Key，从浏览器直连 OpenAI 兼容模型。',
    serverEndpointLabel: '服务端地址',
    serverEndpointNote: '无需 API Key。保持默认地址，或填写兼容的 Atoms 服务端地址。',
    stepToolServer: '服务端工具调用',
    projectEmpty: '你的应用会出现在这里。',
    untitled: '未命名应用',
    agentName: 'ATOMS',
    traceTitle: '智能体执行过程',
    traceRunning: '智能体正在工作…',
    steps: '步',
    stepPrepare: '准备请求',
    stepModelRound: '调用模型 · 第 {n} 轮',
    stepModelWaiting: '{model} · 等待响应 {sec}s',
    stepModelReply: '{model} · 返回 {calls} 个工具调用',
    stepModelFinal: '{model} · 最终回复',
    stepWrite: '写入 {path}',
    stepDelete: '删除 {path}',
    stepToolValidate: '运行校验 validate_app',
    stepToolCall: '调用工具 {name}',
    stepToolFailed: '工具返回错误',
    stepValidate: '校验代码并构建预览',
    cancel: '取消',
    cancelled: '已取消本次生成，未创建新版本。',
    checksPassed: '通过 {passed}/{total} 项检查',
    modelNotConfiguredShort: '请先在设置里配置生成方式',
    modelNotConfigured: '还没有可用的生成方式。请打开「设置 → 生成方式」，启用默认的服务端模式（无需 Key），或选择自带模型 Key 并填写配置。',
    modelErrorTitle: '模型调用失败，未生成新版本。',
    settingsTitle: '设置',
    settingsDesc: 'Atoms Lab 默认通过 Atoms 服务端匿名接口生成应用——无需 API Key。你也可以在下方切换为「自带模型 Key」，由当前浏览器直连 OpenAI 兼容接口。',
    engineLabel: '模型服务商（BYOK）',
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
    aboutIntro: 'Atoms Lab 是一个静态 AI 应用构建器。默认调用 Atoms 服务端匿名接口，无需 API Key；也可以在设置里切换为浏览器直连的自带模型。项目、版本与预览都保存在浏览器中。',
    aboutSteps: [
      ['生成方式', '默认的服务端模式无需 API Key：请求发往 Atoms 匿名接口，由服务端智能体返回应用文件与自包含预览。也可以在设置里切换为自带模型 Key，直连任意 OpenAI 兼容接口。'],
      ['智能体循环', '每轮把最近对话与当前工作区发给模型，并提供三个工具：write_file、delete_file、validate_app。模型通过工具调用改文件、跑校验、修失败项，最后用文字总结——不再一次性返回整份 JSON。'],
      ['代码校验', '服务端模式直接使用服务端返回的校验结果；本地 BYOK 模式在预览前检查文档结构、CSS 花括号配对、JavaScript 语法以及外部网络依赖。'],
      ['独立执行沙箱', '每个服务端生成的应用都在独立后端容器中运行（--network=none、只读根文件系统、CPU/内存/pids 限额）；预览 iframe 使用 opaque origin（无 allow-same-origin），应用数据经沙箱 KV 接口按应用隔离持久化。'],
      ['迭代、版本与分享', '追问会带上最近 12 条文字对话与当前文件，让智能体在现有应用上修改。每轮成功生成都会保存为不可变版本；分享链接会把整个应用编码进 URL，导出可下载单文件 HTML。'],
    ],
    aboutFooter: '持久化：localStorage · 分享：URL 编码载荷（超限自动降级） · 生成：Atoms 服务端智能体 / 自带模型 Key。',
    aboutClose: '知道了',
    remixed: '已复刻到你的工作区',
    storageFull: '浏览器存储空间已满——请导出备份并删除旧项目。',
    storageDegraded: '浏览器存储空间已满，已清理旧版本的预览快照，当前版本已保留。',
    shareDegraded: '分享内容未包含内联运行时，预览可能不完整；重新生成应用可恢复完整预览。',
    remixDegraded: '已复刻，但未包含内联运行时；重新生成应用可恢复完整预览。',
    exported: '已导出单文件 HTML',
    generationError: '模型生成失败，请到设置中检查配置与错误信息。',
    validationWarning: '校验存在告警：',
    gallery: '作品广场',
    galleryTag: '公开作品',
    galleryEyebrow: '公开作品广场',
    galleryTitle: '作品广场',
    gallerySub: '这里展示 Atoms 服务端成功生成的应用，所有人可见。点开可只读预览，也可以一键 Remix 到自己的项目里继续修改。',
    galleryRefresh: '刷新',
    galleryLoading: '正在加载公开作品…',
    galleryEmpty: '还没有公开作品，去生成一个吧。',
    galleryDisabled: '作品广场当前已关闭（服务端未开启）。',
    galleryError: '加载作品广场失败，请稍后重试。',
    galleryLoadMore: '加载更多',
    galleryBack: '返回广场',
    galleryRemix: 'Remix 到我的项目',
    galleryDetailLoading: '正在加载预览…',
    galleryDetailMissing: '该作品不存在或已被移除。',
    galleryDetailError: '加载作品预览失败，请稍后重试。',
    galleryRemixed: '已 Remix 到我的项目',
    galleryRemixFailed: 'Remix 失败，该作品无法导入。',
    galleryPass: '通过',
    galleryFail: '未通过',
    galleryUnknown: '未验证',
    galleryPreview: '预览',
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
  cancels: new Map(),
  share: null,
  mobileView: 'chat',
  gallery: {
    open: false,
    loaded: false,
    loading: false,
    items: [],
    total: 0,
    offset: 0,
    limit: 20,
    error: '',
    disabled: false,
    selectedId: null,
    detail: null,
    detailLoading: false,
    detailError: '',
    detailFrameKey: '',
  },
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
  const res = store.saveDBWithReport ? store.saveDBWithReport(state.db) : { ok: store.saveDB(state.db), degraded: false };
  if (!res.ok) {
    showToast(t('storageFull'));
    return false;
  }
  if (res.degraded) showToast(t('storageDegraded'));
  return true;
}

function serverModeOn(settings) {
  const cfg = (settings || state.settings || {}).server;
  return !!(cfg && cfg.enabled !== false);
}

function serverBaseUrl(settings) {
  const cfg = (settings || state.settings || {}).server;
  const url = cfg && typeof cfg.baseUrl === 'string' ? cfg.baseUrl.trim() : '';
  return url || llm.ATOMS_SERVER_BASE;
}

function serverReady(settings) {
  const cfg = (settings || state.settings || {}).server;
  return !!(cfg && cfg.enabled !== false && typeof cfg.baseUrl === 'string' && cfg.baseUrl.trim());
}

function generationMode(settings) {
  return serverModeOn(settings) ? 'server' : 'byok';
}

function errorText(err) {
  if (err && err.name === 'AtomsServerError') {
    return llm.atomsErrorMessage(err.code, err.detail) || String(err.message || err);
  }
  if (err && err.code && llm.atomsErrorMessage(err.code, '').indexOf('生成服务请求失败') !== 0) {
    return llm.atomsErrorMessage(err.code, err.detail || '');
  }
  return String((err && err.message) || err);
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
  const label = $('#provider-label');
  const dot = $('#provider-dot');
  if (serverModeOn()) {
    if (serverReady()) {
      label.textContent = t('providerServer');
      dot.className = 'status-dot llm';
    } else {
      label.textContent = t('providerNone');
      dot.className = 'status-dot warn';
    }
    return;
  }
  const configured = llm.llmConfigured(state.settings);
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
  state.gallery.open = false;
  state.gallery.selectedId = null;
  state.gallery.detail = null;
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
  state.gallery.open = false;
  state.gallery.selectedId = null;
  state.gallery.detail = null;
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
    state.gallery.open = false;
    openSharePayload(hash.slice(7));
    return;
  }
  state.share = null;
  if (hash.startsWith('#app=')) {
    const appId = decodeURIComponent(hash.slice(5));
    if (appId) {
      state.currentId = null;
      state.gallery.open = true;
      renderAll();
      if (!state.gallery.loaded) loadGallery({ reset: true }).then(() => openGalleryApp(appId));
      else openGalleryApp(appId);
      return;
    }
  }
  if (hash === '#gallery') {
    state.currentId = null;
    state.gallery.open = true;
    renderAll();
    if (!state.gallery.loaded) loadGallery({ reset: true });
    return;
  }
  state.gallery.open = false;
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
  if (serverModeOn()) {
    if (serverReady()) return true;
  } else if (llm.llmConfigured(state.settings)) {
    return true;
  }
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
  state.gallery.open = false;
  state.gallery.selectedId = null;
  state.gallery.detail = null;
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

function ensureProjectHistory(project) {
  if (Array.isArray(project.history)) return project.history;
  const hist = [];
  for (const m of project.messages || []) {
    if (!m) continue;
    if (m.role === 'user') hist.push({ role: 'user', content: m.content });
    else if (m.role === 'agent' && !(m.meta && m.meta.error)) hist.push({ role: 'assistant', content: m.content });
  }
  project.history = hist;
  return hist;
}

async function ensureVersionRuntime({ id, version, html, files, baseUrl }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await llm.registerAtomsRuntime({
      baseUrl: baseUrl || serverBaseUrl(),
      id,
      version,
      html,
      files,
      signal: ctrl.signal,
    });
    const base = serverBaseUrl();
    return {
      runtimeId: res.id || id || '',
      runtimeUrl: runtime.withRuntimeVersion(runtime.absoluteRuntimeUrl(res.runtimeUrl, base), version),
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function runGeneration(project, prompt, opts) {
  if (state.runs.has(project.id)) return;
  if (!ensureModelReady()) return;
  const mode = opts.mode;
  const useServer = serverModeOn();
  const modelName = useServer ? 'atoms-server' : state.settings.llm.model;
  const prevVersion = store.activeVersion(project);
  const appLang = mode === 'update' && project.lang ? project.lang : catalog.languageFromPrompt(prompt);
  const priorHistory = ensureProjectHistory(project).slice();

  store.addMessage(project, 'user', prompt, null);
  project.updatedAt = Date.now();
  persist();

  const run = { projectId: project.id, steps: [], startedAt: Date.now() };
  state.runs.set(project.id, run);
  const controller = new AbortController();
  state.cancels.set(project.id, controller);
  renderSidebar();
  updateRunUi(project);

  const addStep = (id, label) => {
    const s = { id, label, detail: '', status: 'pending' };
    run.steps.push(s);
    return s;
  };
  const stepPrepare = addStep('prepare', t('stepPrepare'));
  const stepValidate = addStep('validate', t('stepValidate'));
  const insertBeforeValidate = (step) => {
    const idx = run.steps.indexOf(stepValidate);
    if (idx === -1) run.steps.push(step);
    else run.steps.splice(idx, 0, step);
  };

  let timer = null;
  let activeModelStep = null;
  let activeStarted = 0;
  const toolStepByCall = new Map();

  const toolLabel = (ev) => {
    const path = ev.args && ev.args.path ? ev.args.path : '';
    if (ev.name === 'write_file') return t('stepWrite', { path: path || 'file' });
    if (ev.name === 'delete_file') return t('stepDelete', { path: path || 'file' });
    if (ev.name === 'validate_app') return t('stepToolValidate');
    if (ev.name === 'server_tool') return t('stepToolServer');
    return t('stepToolCall', { name: ev.name || 'tool' });
  };

  const onEvent = (ev) => {
    if (ev.type === 'model-start') {
      const st = {
        id: 'model-' + ev.round,
        label: t('stepModelRound', { n: ev.round }),
        detail: t('stepModelWaiting', { model: ev.model || modelName, sec: 0 }),
        status: 'running',
      };
      insertBeforeValidate(st);
      activeModelStep = st;
      activeStarted = Date.now();
      updateRunUi(project);
      return;
    }
    if (ev.type === 'model-end') {
      if (activeModelStep) {
        activeModelStep.status = 'done';
        activeModelStep.detail = ev.toolCalls > 0
          ? t('stepModelReply', { model: ev.model || modelName, calls: ev.toolCalls })
          : t('stepModelFinal', { model: ev.model || modelName });
        activeModelStep = null;
      }
      updateRunUi(project);
      return;
    }
    if (ev.type === 'tool-start') {
      const key = ev.id || (ev.round + ':' + ev.name);
      const st = { id: 'tool-' + key, label: toolLabel(ev), detail: '', status: 'running' };
      toolStepByCall.set(key, st);
      insertBeforeValidate(st);
      updateRunUi(project);
      return;
    }
    if (ev.type === 'tool-end') {
      const key = ev.id || (ev.round + ':' + ev.name);
      const st = toolStepByCall.get(key);
      if (!st) return;
      toolStepByCall.delete(key);
      const r = ev.result || {};
      if (ev.name === 'write_file') {
        st.status = r.ok ? 'done' : 'error';
        st.detail = r.ok
          ? `${r.lines} ${state.uiLang === 'zh' ? '行' : 'lines'} · ${(r.bytes / 1024).toFixed(1)} KB`
          : String(r.error || t('stepToolFailed'));
      } else if (ev.name === 'delete_file') {
        st.status = r.ok ? 'done' : 'error';
        st.detail = r.ok ? '' : String(r.error || t('stepToolFailed'));
      } else if (ev.name === 'validate_app') {
        st.status = 'done';
        const failed = (r.failed || []).map((f) => f.id).join(', ');
        st.detail = t('checksPassed', { passed: r.passed || 0, total: r.total || 0 }) + (failed ? ' · ' + failed : '');
      } else {
        st.status = r.ok ? 'done' : 'error';
        st.detail = r.ok ? '' : String(r.error || t('stepToolFailed'));
      }
      updateRunUi(project);
    }
  };

  try {
    stepPrepare.status = 'running';
    updateRunUi(project);
    await sleep(120);
    stepPrepare.detail = (useServer ? 'server · ' : '') + (prevVersion
      ? `${prevVersion.files.length} files · v${prevVersion.idx} · ${priorHistory.length} history msgs`
      : `new app · ${appLang === 'zh' ? 'Chinese' : 'English'}`);
    stepPrepare.status = 'done';
    updateRunUi(project);

    timer = setInterval(() => {
      if (!activeModelStep || activeModelStep.status !== 'running') return;
      const sec = Math.floor((Date.now() - activeStarted) / 1000);
      activeModelStep.detail = t('stepModelWaiting', { model: modelName, sec });
      updateRunUi(project);
    }, 1000);

    const runArgs = {
      settings: state.settings,
      prompt,
      files: prevVersion ? prevVersion.files : [],
      history: priorHistory,
      lang: appLang,
      signal: controller.signal,
      onEvent,
    };
    const res = useServer
      ? await agent.runServerAgent(runArgs)
      : await agent.runAgent(runArgs);

    const serverRuntime = useServer
      ? await ensureVersionRuntime({
        id: runtime.projectRuntimeId(project.id),
        version: res.taskId || ('v' + Date.now()),
        html: res.previewHtml,
      })
      : null;

    const validation = (res.validation && typeof res.validation === 'object' && Array.isArray(res.validation.checks))
      ? res.validation
      : catalog.validateFiles(res.files, { previewHtml: res.previewHtml });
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
    const title = (prevVersion && prevVersion.spec && prevVersion.spec.title) || project.title || prompt.trim().slice(0, 28);
    const plan = run.steps.map((s) => s.label).slice(0, 12);
    const versionModel = useServer ? ((res.meta && res.meta.model) || modelName) : state.settings.llm.model;
    const versionMeta = res.meta && typeof res.meta === 'object'
      ? Object.assign({}, res.meta, res.durationMs ? { duration_ms: res.meta.duration_ms || res.durationMs } : {})
      : (res.durationMs ? { duration_ms: res.durationMs } : null);
    const version = store.appendVersion(project, {
      prompt,
      summary,
      plan,
      files: res.files,
      previewHtml: res.previewHtml || '',
      runtimeUrl: serverRuntime ? serverRuntime.runtimeUrl : (res.runtimeUrl || ''),
      runtimeId: serverRuntime ? serverRuntime.runtimeId : (res.runtimeId || ''),
      validation,
      meta: versionMeta,
      spec: {
        title,
        lang: appLang,
        provider: useServer ? 'atoms-server' : state.settings.llm.provider,
        color: (useServer || state.settings.llm.provider === 'opencode') ? '#e2542c' : '#2563eb',
      },
      source: 'llm',
      model: versionModel,
    });
    if (!project.title) project.title = title;
    project.history = res.history.slice(-60);

    store.addMessage(project, 'agent', summary, {
      versionId: version.id,
      idx: version.idx,
      steps: run.steps.map((s) => ({ label: s.label, detail: s.detail, status: s.status })),
      plan,
      source: 'llm',
      model: versionModel,
    });
    state.runs.delete(project.id);
    state.cancels.delete(project.id);
    persist();
    if (state.currentId === project.id) {
      state.tab = 'preview';
      state.previewKey = null;
      if (window.innerWidth <= 900) state.mobileView = 'preview';
      renderAll();
    } else {
      renderSidebar();
      renderProvider();
    }
  } catch (err) {
    const aborted = err && err.name === 'AbortError';
    const message = aborted ? t('cancelled') : errorText(err);
    const runningStep = run.steps.find((s) => s.status === 'running');
    if (runningStep) {
      runningStep.status = 'error';
      runningStep.detail = message;
    } else {
      const errStep = addStep('error', t('stepToolFailed'));
      errStep.status = 'error';
      errStep.detail = message;
    }
    state.runs.delete(project.id);
    state.cancels.delete(project.id);
    store.addMessage(project, 'agent', aborted ? message : t('modelErrorTitle') + '\n' + message, {
      error: true,
      steps: run.steps.map((s) => ({ label: s.label, detail: s.detail, status: s.status })),
    });
    persist();
    if (state.currentId === project.id) renderWorkspace();
    renderSidebar();
    showToast(aborted ? t('cancelled') : t('generationError'));
  } finally {
    if (timer) clearInterval(timer);
    state.cancels.delete(project.id);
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

function stepHtml(s) {
  const p = messages.stepPatch(s);
  return `<div class="${p.className}">
      <span class="step-icon">${p.icon}</span>
      <div class="step-body">
        <div class="step-label">${escapeHtml(p.label)}</div>
        ${p.detail ? `<div class="step-detail">${escapeHtml(p.detail)}</div>` : ''}
      </div>
    </div>`;
}

function stepsHtml(steps) {
  return (steps || []).map(stepHtml).join('');
}

function setText(el, text) {
  if (!el || el.textContent === text) return;
  if (el.firstChild && el.firstChild.nodeType === 3 && el.childNodes.length === 1) {
    el.firstChild.nodeValue = text;
  } else {
    el.textContent = text;
  }
}

function applyStepPatch(el, step) {
  if (!el) return;
  const p = messages.stepPatch(step);
  el.className = p.className;
  setText(el.querySelector('.step-icon'), p.icon);
  setText(el.querySelector('.step-label'), p.label);
  let detail = el.querySelector('.step-detail');
  if (p.detail) {
    if (!detail) {
      detail = document.createElement('div');
      detail.className = 'step-detail';
      const body = el.querySelector('.step-body');
      if (body) body.appendChild(detail);
    }
    setText(detail, p.detail);
  } else if (detail) {
    detail.remove();
  }
}

function patchRunBlock(node, run, prevStepSigs) {
  const list = node.querySelector('.trace-steps');
  if (!list) return prevStepSigs;
  const steps = run.steps || [];
  const nextSigs = steps.map(messages.stepSignature);
  for (const op of messages.diffList(prevStepSigs, nextSigs)) {
    if (op.type === 'replace') {
      applyStepPatch(list.children[op.index], steps[op.index]);
    } else if (op.type === 'append') {
      const box = document.createElement('div');
      box.innerHTML = stepsHtml(steps.slice(op.from));
      while (box.firstElementChild) list.appendChild(box.firstElementChild);
    } else if (op.type === 'truncate') {
      while (list.children.length > op.from) list.lastElementChild.remove();
    }
  }
  return nextSigs;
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
          <button type="button" class="trace-cancel" data-cancel-run="${escapeHtml(run.projectId)}">${escapeHtml(t('cancel'))}</button>
        </div>
        <div class="trace-steps">${stepsHtml(run.steps)}</div>
      </div>
    </div>
  </div>`;
}

const messageRenderState = new WeakMap();

function renderMessages(project) {
  const wrap = $('#messages');
  if (!wrap) return;
  const nearBottom = wrap.scrollHeight - wrap.scrollTop - wrap.clientHeight < 140;
  const prevHeight = wrap.scrollHeight;
  const run = state.runs.get(project.id);
  const items = [];
  for (const m of project.messages) {
    if (m.role === 'user') {
      items.push({
        kind: 'msg',
        sig: messages.messageSignature(m, state.uiLang),
        html: `<div class="msg user"><div class="bubble">${escapeHtml(m.content)}</div></div>`,
      });
    } else {
      items.push({ kind: 'msg', sig: messages.messageSignature(m, state.uiLang), html: renderAgentMessage(m) });
    }
  }
  if (run) {
    items.push({
      kind: 'run',
      sig: messages.runHeaderSignature(run, state.uiLang),
      stepSigs: (run.steps || []).map(messages.stepSignature),
      html: renderRunBlock(run),
    });
  }
  let st = messageRenderState.get(wrap);
  if (!st || st.projectId !== project.id || st.kinds.length !== wrap.children.length) {
    wrap.innerHTML = items.map((x) => x.html).join('');
    st = {
      projectId: project.id,
      kinds: items.map((x) => x.kind),
      sigs: items.map((x) => x.sig),
      stepSigs: items.map((x) => x.stepSigs || null),
    };
    messageRenderState.set(wrap, st);
    if (nearBottom || run) wrap.scrollTop = wrap.scrollHeight;
    return;
  }
  const ops = messages.diffList(st.sigs, items.map((x) => x.sig));
  const replaced = new Set(ops.filter((o) => o.type === 'replace').map((o) => o.index));
  for (let i = 0; i < items.length; i += 1) {
    if (items[i].kind === 'run' && st.kinds[i] === 'run' && !replaced.has(i)) {
      st.stepSigs[i] = patchRunBlock(wrap.children[i], run, st.stepSigs[i] || []);
    }
  }
  for (const op of ops) {
    if (op.type === 'replace') {
      const node = wrap.children[op.index];
      const item = items[op.index];
      if (node) node.outerHTML = item.html;
      st.kinds[op.index] = item.kind;
      st.sigs[op.index] = item.sig;
      st.stepSigs[op.index] = item.stepSigs || null;
    } else if (op.type === 'append') {
      const box = document.createElement('div');
      box.innerHTML = items.slice(op.from).map((x) => x.html).join('');
      const frag = document.createDocumentFragment();
      while (box.firstElementChild) frag.appendChild(box.firstElementChild);
      wrap.appendChild(frag);
      for (let i = op.from; i < items.length; i += 1) {
        st.kinds[i] = items[i].kind;
        st.sigs[i] = items[i].sig;
        st.stepSigs[i] = items[i].stepSigs || null;
      }
    } else if (op.type === 'truncate') {
      while (wrap.children.length > op.from) wrap.lastElementChild.remove();
      st.kinds.length = op.from;
      st.sigs.length = op.from;
      st.stepSigs.length = op.from;
    }
  }
  if (nearBottom && wrap.scrollHeight > prevHeight) wrap.scrollTop = wrap.scrollHeight;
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

function versionRuntimeUrl(version) {
  return runtime.versionRuntimeUrl(version, serverBaseUrl());
}

function setIsolatedFrame(frame, runtimeUrl, html, scope) {
  if (!frame) return false;
  if (runtimeUrl) {
    frame.removeAttribute('srcdoc');
    frame.setAttribute('sandbox', runtime.SANDBOX_RUNTIME);
    if (frame.getAttribute('src') !== runtimeUrl) frame.src = runtimeUrl;
    return true;
  }
  frame.removeAttribute('src');
  frame.setAttribute('sandbox', runtime.SANDBOX_FALLBACK);
  frame.srcdoc = runtime.namespacedPreviewHtml(html, scope);
  return false;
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
    state.previewRuntime = '';
    return;
  }
  empty.hidden = true;
  bf.hidden = false;
  bf.classList.toggle('phone', state.device === 'phone');
  url.textContent = 'atomslab.app / ' + slugify(project.title || 'app') + '-v' + version.idx;
  const runtimeUrl = versionRuntimeUrl(version);
  if (state.previewKey !== version.id || state.previewRuntime !== runtimeUrl) {
    state.previewKey = version.id;
    state.previewRuntime = runtimeUrl;
    try {
      setIsolatedFrame(frame, runtimeUrl, catalog.previewHtmlFor(version), 'p:' + project.id);
    } catch (err) {
      setIsolatedFrame(frame, '', '<!doctype html><html><body style="font-family:sans-serif;padding:24px">Preview failed to build.</body></html>');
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
  const galleryOpen = !!state.gallery.open && !sharing && !project;
  $('#share-view').hidden = !sharing;
  $('#home').hidden = !!project || sharing || galleryOpen;
  $('#gallery').hidden = !galleryOpen;
  $('#workspace').hidden = !project || sharing || galleryOpen;
  const galleryBtn = $('#gallery-btn');
  if (galleryBtn) galleryBtn.classList.toggle('on', galleryOpen);
  if (sharing) {
    $('#top-project-title').textContent = 'Atoms Lab';
    $('#top-badge').hidden = true;
    $('#share-btn').hidden = true;
    $('#export-btn').hidden = true;
    return;
  }
  if (galleryOpen) {
    document.title = t('gallery') + ' — Atoms Lab';
    $('#top-project-title').textContent = t('gallery');
    $('#top-badge').hidden = true;
    $('#share-btn').hidden = true;
    $('#export-btn').hidden = true;
    renderGallery();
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
      <span>Prompt</span><em>→</em><span>Model</span><em>⇄</em><span>Tools</span><em>→</em><span>Workspace</span><em>→</em><span>Validate</span><em>→</em><span>Preview</span><em>→</em><span>Version</span><em>→</em><span>Share</span>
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
  const serverBase = serverBaseUrl();
  const mode = serverModeOn() ? 'server' : 'byok';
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
    <label class="field">${escapeHtml(t('modeLabel'))}
      <select id="set-mode" class="input">
        <option value="server"${mode === 'server' ? ' selected' : ''}>${escapeHtml(t('modeServer'))}</option>
        <option value="byok"${mode === 'byok' ? ' selected' : ''}>${escapeHtml(t('modeByok'))}</option>
      </select>
    </label>
    <p class="modal-desc mode-desc" id="set-mode-desc"></p>
    <div id="server-fields" class="mode-panel"${mode === 'server' ? '' : ' hidden'}>
      <label class="field">${escapeHtml(t('serverEndpointLabel'))}
        <input id="set-server-base" class="input" placeholder="${escapeHtml(llm.ATOMS_SERVER_BASE)}" value="${escapeHtml(serverBase)}" autocomplete="off">
      </label>
      <span class="key-note">${escapeHtml(t('serverEndpointNote'))}</span>
    </div>
    <div id="byok-fields" class="mode-panel"${mode === 'byok' ? '' : ' hidden'}>
      <div class="modal-label">${escapeHtml(t('engineLabel'))}</div>
      <label class="field">${escapeHtml(t('providerLabel'))}
        <select id="set-provider" class="input">${options}</select>
      </label>
      <div class="settings-grid">
        <label class="field">${escapeHtml(t('baseUrlLabel'))}
          <input id="set-base" class="input" placeholder="https://api.roroll.fun/opencode" value="${escapeHtml(cfg.baseUrl || '')}" autocomplete="off">
        </label>
        <label class="field">${escapeHtml(t('modelLabel'))}
          <input id="set-model" class="input" list="model-presets" placeholder="deepseek-v4.1-flash" value="${escapeHtml(cfg.model || '')}" autocomplete="off">
          <datalist id="model-presets"></datalist>
        </label>
      </div>
      <label class="field">${escapeHtml(t('apiKeyLabel'))}
        <input id="set-key" class="input" type="password" placeholder="${escapeHtml(t('apiKeyPh'))}" value="${escapeHtml(cfg.apiKey || '')}" autocomplete="off">
      </label>
      <span class="key-note">${escapeHtml(t('keyNote'))}</span>
    </div>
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

  const modeSel = $('#set-mode');
  const modeDesc = $('#set-mode-desc');
  const serverFields = $('#server-fields');
  const byokFields = $('#byok-fields');
  const serverBaseEl = $('#set-server-base');
  const providerSel = $('#set-provider');
  const baseEl = $('#set-base');
  const modelEl = $('#set-model');
  const keyEl = $('#set-key');
  const datalist = $('#model-presets');

  function applyMode(m) {
    const isServer = m !== 'byok';
    if (serverFields) serverFields.hidden = !isServer;
    if (byokFields) byokFields.hidden = isServer;
    if (modeDesc) modeDesc.textContent = isServer ? t('modeServerDesc') : t('modeByokDesc');
  }
  function applyProvider(p, resetFields) {
    const preset = llm.PROVIDERS[p] || llm.PROVIDERS.custom;
    datalist.innerHTML = preset.models.map((m) => `<option value="${escapeHtml(m)}"></option>`).join('');
    if (p === 'custom') return;
    if (resetFields) {
      baseEl.value = preset.baseUrl;
      modelEl.value = preset.model;
    }
  }
  applyMode(mode);
  applyProvider(provider, false);
  if (modeSel) modeSel.addEventListener('change', () => applyMode(modeSel.value));
  providerSel.addEventListener('change', () => applyProvider(providerSel.value, true));
  $('#set-clear').addEventListener('click', () => { keyEl.value = ''; });
  $('#set-save').addEventListener('click', () => {
    const nextMode = modeSel ? modeSel.value : mode;
    state.settings.server = {
      enabled: nextMode !== 'byok',
      baseUrl: serverBaseEl ? (serverBaseEl.value.trim() || llm.ATOMS_SERVER_BASE) : serverBase,
    };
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
  const degradedInitial = $('#share-degraded');
  if (degradedInitial) { degradedInitial.hidden = true; degradedInitial.textContent = ''; }
  $('#share-title').textContent = 'Shared app';
  try {
    const data = await store.decodeShare(payload);
    state.share = { data };
    $('#share-title').textContent = data.title || t('untitled');
    setIsolatedFrame($('#share-frame'), data.runtimeUrl || '', catalog.previewHtmlFor(data), 's:' + runtime.hashScope(payload));
    $('#share-frame').hidden = false;
    $('#share-remix-btn').hidden = false;
    const degradedEl = $('#share-degraded');
    if (degradedEl) {
      degradedEl.hidden = !data.preview_degraded;
      degradedEl.textContent = data.preview_degraded ? t('shareDegraded') : '';
    }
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
  const remixSummary = (data.summary || pickLang('已从分享链接复刻该应用。', 'Remixed from a shared link.', lang))
    + (data.preview_degraded ? '\n' + t('remixDegraded') : '');
  const version = store.appendVersion(project, {
    prompt: data.title || '',
    summary: remixSummary,
    plan: [],
    files: data.files,
    previewHtml: data.previewHtml || '',
    validation: data.validation || null,
    spec,
    source: 'remix',
    model: 'Shared app',
  });
  store.addMessage(project, 'agent', remixSummary, {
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

function timeMs(value) {
  if (typeof value === 'number') return value;
  const n = Date.parse(String(value || ''));
  return Number.isFinite(n) ? n : 0;
}

function isTransientError(err) {
  const code = err && err.code;
  return code === 'network' || code === 'timeout' || code === 'rate_limited' || code === 'internal' || code === 'busy';
}

async function withTransientRetry(fn, attempts = 3, baseDelayMs = 600) {
  let lastErr = null;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err) || i === attempts - 1) throw err;
      await sleep(baseDelayMs * (i + 1));
    }
  }
  throw lastErr;
}

function openGallery() {
  state.currentId = null;
  state.share = null;
  state.gallery.open = true;
  closeSidebar();
  history.replaceState(null, '', location.pathname + location.search + '#gallery');
  renderAll();
  if (!state.gallery.loaded) loadGallery({ reset: true });
}

async function loadGallery({ reset = false } = {}) {
  const g = state.gallery;
  if (g.loading) return;
  if (reset) {
    g.items = [];
    g.total = 0;
    g.offset = 0;
    g.error = '';
    g.disabled = false;
    g.loaded = true;
    g.selectedId = null;
    g.detail = null;
    g.detailError = '';
    g.detailLoading = false;
  }
  g.loading = true;
  renderGallery();
  try {
    const out = await withTransientRetry(() => llm.listAtomsApps({
      baseUrl: serverBaseUrl(),
      limit: g.limit,
      offset: g.offset,
    }));
    const incoming = Array.isArray(out.apps) ? out.apps : [];
    g.items = reset ? incoming : g.items.concat(incoming);
    g.total = Number.isFinite(out.total) ? out.total : g.items.length;
    g.offset = g.items.length;
    g.error = '';
    g.disabled = false;
  } catch (err) {
    if (err && err.code === 'disabled') {
      g.disabled = true;
      g.error = t('galleryDisabled');
    } else {
      g.error = t('galleryError');
    }
  } finally {
    g.loading = false;
    renderGallery();
  }
}

function galleryCardHtml(app) {
  const id = String(app.id || '');
  const prompt = String(app.prompt || '').trim() || t('untitled');
  const appType = String(app.app_type || 'app');
  const verdict = String(app.verdict || 'unknown');
  const verdictClass = verdict === 'pass' || verdict === 'fail' ? verdict : 'unknown';
  const verdictLabel = verdict === 'pass' ? t('galleryPass') : verdict === 'fail' ? t('galleryFail') : t('galleryUnknown');
  const ts = timeMs(app.created_at);
  const when = ts ? formatRelative(ts, state.uiLang) : '';
  const whenFull = ts ? formatDate(ts, state.uiLang) : '';
  const bytes = Math.max(0, Number(app.preview_bytes) || 0);
  const kb = bytes >= 1024 ? (bytes / 1024).toFixed(1) + ' KB' : bytes + ' B';
  const metaParts = [];
  if (when) metaParts.push('<span title="' + escapeHtml(whenFull) + '">' + escapeHtml(when) + '</span>');
  if (app.model) metaParts.push('<span>' + escapeHtml(String(app.model)) + '</span>');
  metaParts.push('<span>' + escapeHtml((Number(app.rounds) || 0) + 'r · ' + (Number(app.tool_calls) || 0) + 't') + '</span>');
  metaParts.push('<span>' + escapeHtml(t('galleryPreview') + ' ' + kb) + '</span>');
  return `<button type="button" class="gal-card" data-gallery-app="${escapeHtml(id)}">
    <span class="gal-card-top">
      <span class="gal-type ${appType === 'react' ? 'react' : 'vanilla'}">${escapeHtml(appType)}</span>
      <span class="gal-verdict ${verdictClass}">${escapeHtml(verdictLabel)}</span>
    </span>
    <span class="gal-prompt">${escapeHtml(prompt)}</span>
    <span class="gal-meta">${metaParts.join('')}</span>
  </button>`;
}

function renderGalleryDetail() {
  const g = state.gallery;
  const panel = $('#gallery-detail');
  const titleEl = $('#gallery-detail-title');
  const metaEl = $('#gallery-detail-meta');
  const stateEl = $('#gallery-detail-state');
  const frame = $('#gallery-frame');
  const remixBtn = $('#gallery-remix-btn');
  if (!panel || !titleEl || !metaEl || !stateEl || !frame || !remixBtn) return;
  if (!g.selectedId) {
    panel.hidden = true;
    frame.srcdoc = '';
    return;
  }
  panel.hidden = false;
  const item = g.items.find((x) => x.id === g.selectedId);
  const fallbackTitle = item ? String(item.prompt || '').trim() : '';
  if (g.detailLoading) {
    titleEl.textContent = fallbackTitle || t('galleryDetailLoading');
    metaEl.textContent = '';
    stateEl.hidden = false;
    stateEl.className = 'gallery-state';
    stateEl.textContent = t('galleryDetailLoading');
    frame.hidden = true;
    remixBtn.disabled = true;
    return;
  }
  if (g.detailError) {
    titleEl.textContent = fallbackTitle || t('galleryDetailError');
    metaEl.textContent = '';
    stateEl.hidden = false;
    stateEl.className = 'gallery-state error';
    stateEl.textContent = g.detailError;
    frame.hidden = true;
    remixBtn.disabled = true;
    return;
  }
  const d = g.detail;
  if (!d) {
    panel.hidden = true;
    return;
  }
  const prompt = String(d.prompt || '').trim() || fallbackTitle || t('untitled');
  titleEl.textContent = prompt;
  titleEl.title = prompt;
  const ts = timeMs(d.created_at);
  const meta = d.meta && typeof d.meta === 'object' ? d.meta : {};
  const verdict = d.validation && typeof d.validation === 'object' ? d.validation.verdict : '';
  const metaParts = [];
  if (d.app_type) metaParts.push(String(d.app_type));
  if (meta.model) metaParts.push(String(meta.model));
  if (ts) metaParts.push(formatDate(ts, state.uiLang));
  if (verdict) metaParts.push(verdict);
  if (meta.rounds != null) metaParts.push((Number(meta.rounds) || 0) + ' rounds');
  if (meta.tool_calls != null) metaParts.push((Number(meta.tool_calls) || 0) + ' calls');
  metaEl.textContent = metaParts.join(' · ');
  stateEl.hidden = true;
  stateEl.textContent = '';
  frame.hidden = false;
  remixBtn.disabled = false;
  const preview = typeof d.preview_html === 'string' && d.preview_html.trim()
    ? d.preview_html
    : catalog.previewHtmlFor(Array.isArray(d.files) ? d.files : []);
  const explicitRuntime = d.runtime_url ? runtime.absoluteRuntimeUrl(d.runtime_url, serverBaseUrl()) : '';
  const cacheKey = String(d.id || '') + ':' + preview.length;
  if (!explicitRuntime && d.id && d.preview_html && !state.runtimeCache) state.runtimeCache = {};
  if (!explicitRuntime && d.id && d.preview_html && !state.runtimeCache[cacheKey]) {
    state.runtimeCache[cacheKey] = 'loading';
    ensureVersionRuntime({ id: 'pub_' + String(d.id).replace(/[^A-Za-z0-9_-]/g, ''), html: d.preview_html }).then((r) => {
      state.runtimeCache[cacheKey] = r ? r.runtimeUrl : 'failed';
      if (g.selectedId === d.id && g.detail === d) renderGalleryDetail();
    });
  }
  const cached = state.runtimeCache && state.runtimeCache[cacheKey];
  const finalRuntime = explicitRuntime || (cached && cached !== 'loading' && cached !== 'failed' ? cached : '');
  const key = cacheKey + ':' + finalRuntime;
  if (g.detailFrameKey !== key) {
    g.detailFrameKey = key;
    setIsolatedFrame(frame, finalRuntime, preview, 'g:' + d.id);
  }
}

function renderGallery() {
  const g = state.gallery;
  const section = $('#gallery');
  if (!section) return;
  section.hidden = !g.open;
  if (!g.open) return;
  const stateEl = $('#gallery-state');
  const grid = $('#gallery-grid');
  const more = $('#gallery-load-more');
  let stateMsg = '';
  let stateCls = 'gallery-state';
  if (g.loading && !g.items.length) {
    stateMsg = t('galleryLoading');
  } else if (g.disabled) {
    stateMsg = t('galleryDisabled');
    stateCls = 'gallery-state error';
  } else if (g.error) {
    stateMsg = g.error;
    stateCls = 'gallery-state error';
  } else if (g.loaded && !g.loading && !g.items.length) {
    stateMsg = t('galleryEmpty');
  }
  if (stateEl) {
    stateEl.hidden = !stateMsg;
    stateEl.className = stateCls;
    stateEl.textContent = stateMsg;
  }
  if (grid) grid.innerHTML = g.items.map(galleryCardHtml).join('');
  if (more) {
    const hasMore = !g.disabled && !g.error && g.items.length < g.total;
    more.hidden = !hasMore;
    more.disabled = g.loading;
  }
  renderGalleryDetail();
}

async function openGalleryApp(id) {
  if (!id) return;
  const g = state.gallery;
  g.selectedId = id;
  g.detail = null;
  g.detailError = '';
  g.detailLoading = true;
  g.detailFrameKey = '';
  renderGallery();
  try {
    const detail = await withTransientRetry(() => llm.getAtomsApp({ baseUrl: serverBaseUrl(), id }));
    if (g.selectedId !== id) return;
    g.detail = detail;
  } catch (err) {
    if (g.selectedId !== id) return;
    if (err && err.code === 'disabled') g.detailError = t('galleryDisabled');
    else if (err && err.code === 'not_found') g.detailError = t('galleryDetailMissing');
    else g.detailError = t('galleryDetailError');
  } finally {
    if (g.selectedId === id) {
      g.detailLoading = false;
      renderGallery();
    }
  }
}

function closeGalleryDetail() {
  const g = state.gallery;
  g.selectedId = null;
  g.detail = null;
  g.detailError = '';
  g.detailLoading = false;
  g.detailFrameKey = '';
  renderGallery();
}

function remixGalleryApp() {
  const g = state.gallery;
  const detail = g.detail;
  if (!detail) return;
  let imported = null;
  try {
    imported = store.publicAppToImport(detail);
  } catch (err) {
    imported = null;
  }
  if (!imported) {
    showToast(t('galleryRemixFailed'));
    return;
  }
  const lang = (imported.spec && (imported.spec.lang === 'zh' || imported.spec.lang === 'en')) ? imported.spec.lang : 'en';
  const title = imported.title || t('untitled');
  const project = store.createProject(title, lang);
  const baseSummary = imported.summary || pickLang('已从作品广场复刻该应用。', 'Remixed from the public gallery.', lang);
  const summary = baseSummary + (imported.preview_degraded ? '\n' + t('remixDegraded') : '');
  const spec = Object.assign({}, imported.spec || {});
  spec.title = title;
  spec.lang = lang;
  if (!spec.provider) spec.provider = 'atoms-gallery';
  const meta = imported.meta && typeof imported.meta === 'object' ? imported.meta : null;
  const model = (meta && meta.model) || 'Public app';
  const version = store.appendVersion(project, {
    prompt: String(detail.prompt || ''),
    summary,
    plan: [],
    files: imported.files,
    previewHtml: imported.previewHtml || '',
    validation: imported.validation || null,
    meta,
    spec,
    source: 'remix',
    model,
  });
  store.addMessage(project, 'agent', summary, {
    versionId: version.id, idx: 1, steps: [], plan: [], source: 'remix', model,
  });
  project.title = title;
  project.idea = String(detail.prompt || '');
  state.db.projects.unshift(project);
  persist();
  g.open = false;
  g.selectedId = null;
  g.detail = null;
  g.detailError = '';
  g.detailLoading = false;
  g.detailFrameKey = '';
  state.share = null;
  state.currentId = project.id;
  state.tab = 'preview';
  state.activeFile = 'index.html';
  state.previewKey = null;
  state.mobileView = 'preview';
  history.replaceState(null, '', location.pathname + location.search + '#p=' + project.id);
  renderAll();
  showToast(imported.preview_degraded ? t('remixDegraded') : t('galleryRemixed'));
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

  const galleryBtn = $('#gallery-btn');
  if (galleryBtn) galleryBtn.addEventListener('click', openGallery);
  const galleryRefresh = $('#gallery-refresh');
  if (galleryRefresh) galleryRefresh.addEventListener('click', () => loadGallery({ reset: true }));
  const galleryMore = $('#gallery-load-more');
  if (galleryMore) galleryMore.addEventListener('click', () => loadGallery());
  const galleryGrid = $('#gallery-grid');
  if (galleryGrid) galleryGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-gallery-app]');
    if (card) openGalleryApp(card.getAttribute('data-gallery-app'));
  });
  const galleryClose = $('#gallery-detail-close');
  if (galleryClose) galleryClose.addEventListener('click', closeGalleryDetail);
  const galleryRemix = $('#gallery-remix-btn');
  if (galleryRemix) galleryRemix.addEventListener('click', remixGalleryApp);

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

  const messagesEl = $('#messages');
  if (messagesEl) {
    messagesEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cancel-run]');
      if (!btn) return;
      const ctrl = state.cancels.get(btn.getAttribute('data-cancel-run'));
      if (ctrl) ctrl.abort();
    });
  }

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
    const blob = new Blob([catalog.previewHtmlFor(version)], { type: 'text/html;charset=utf-8' });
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
    download(slugify(project.title || 'app') + '.html', store.exportStandaloneHtml(version), 'text/html;charset=utf-8');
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
