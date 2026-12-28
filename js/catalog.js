export const TEMPLATES = [
  { id: 'todo', mark: '✓', color: '#e2542c', name: { zh: '任务清单', en: 'Task Board' }, desc: { zh: '优先级 · 标签 · 搜索', en: 'Priorities · tags · search' }, prompt: { zh: '做一个简洁的任务管理应用，支持优先级、标签和搜索', en: 'Build a clean task manager with priorities, tags and search' } },
  { id: 'notes', mark: '✎', color: '#0f766e', name: { zh: '灵感笔记', en: 'Notebook' }, desc: { zh: 'Markdown · 标签 · 自动保存', en: 'Markdown · tags · autosave' }, prompt: { zh: '做一个杂志风的优雅笔记应用，支持标签、搜索和 Markdown 预览', en: 'Build an editorial-style notebook with tags, search and Markdown preview' } },
  { id: 'habit', mark: '◈', color: '#16a34a', name: { zh: '习惯打卡', en: 'Habit Tracker' }, desc: { zh: '7 天网格 · 连续天数', en: '7-day grid · streaks' }, prompt: { zh: '做一个活泼可爱的习惯追踪应用，7 天打卡网格和连续天数统计', en: 'Build a playful habit tracker with a 7-day grid and streak stats' } },
  { id: 'pomodoro', mark: '◐', color: '#dc2626', name: { zh: '番茄专注', en: 'Focus Timer' }, desc: { zh: '环形计时 · 今日统计', en: 'Ring timer · daily stats' }, prompt: { zh: '做一个暗色玻璃质感的番茄钟专注计时器，带环形进度和今日统计', en: 'Build a glassmorphism focus timer with a ring progress and daily stats' } },
  { id: 'kanban', mark: '▦', color: '#0e7490', name: { zh: '项目看板', en: 'Kanban Board' }, desc: { zh: '拖拽卡片 · 三列流转', en: 'Drag cards · three columns' }, prompt: { zh: '做一个项目看板，三列卡片可以拖拽移动', en: 'Build a kanban board with three columns and draggable cards' } },
  { id: 'expense', mark: '¥', color: '#b45309', name: { zh: '个人记账', en: 'Budget Tracker' }, desc: { zh: '分类统计 · 预算进度', en: 'Categories · budget bar' }, prompt: { zh: '做一个个人记账应用，分类统计和预算进度', en: 'Build a personal expense tracker with category stats and a budget bar' } },
  { id: 'quiz', mark: '?', color: '#7c5cff', name: { zh: '闪卡测验', en: 'Flashcards' }, desc: { zh: '翻转卡片 · 掌握进度', en: 'Flip cards · mastery progress' }, prompt: { zh: '做一个闪卡记忆测验应用，可以翻转卡片并标记掌握程度', en: 'Build a flashcard quiz app with flip cards and mastery tracking' } },
  { id: 'landing', mark: '✦', color: '#1d4ed8', name: { zh: '产品官网', en: 'Product Site' }, desc: { zh: '定价切换 · FAQ · 表单', en: 'Pricing · FAQ · lead form' }, prompt: { zh: '做一个 SaaS 产品落地页，包含定价切换、FAQ 和联系表单，现代杂志感', en: 'Build a SaaS product landing page with pricing toggle, FAQ and contact form, modern editorial feel' } },
];

const EDIT_SUGGESTIONS = {
  zh: [
    { label: '加上搜索和筛选', prompt: '加上搜索框和筛选，让查找内容更方便' },
    { label: '换成暗色主题', prompt: '换成暗色主题，并加一个明暗切换按钮' },
    { label: '优化移动端布局', prompt: '优化手机端布局，确保小屏上操作顺畅且没有横向滚动' },
    { label: '增加统计概览', prompt: '在顶部增加一组统计卡片和简洁的数据可视化' },
  ],
  en: [
    { label: 'Add search & filters', prompt: 'Add a search box and filters so items are easy to find' },
    { label: 'Switch to dark theme', prompt: 'Use a dark theme and add a light/dark toggle button' },
    { label: 'Improve mobile layout', prompt: 'Improve the mobile layout so it feels great on small screens with no horizontal overflow' },
    { label: 'Add an overview', prompt: 'Add a summary row of stat cards and a lightweight visualization' },
  ],
};

export function suggestionsFor(lang) {
  return EDIT_SUGGESTIONS[lang === 'zh' ? 'zh' : 'en'];
}

export function languageFromPrompt(prompt) {
  return /[\u4e00-\u9fff]/.test(String(prompt || '')) ? 'zh' : 'en';
}

export function combineFiles(files) {
  const byPath = {};
  for (const f of files || []) byPath[f.path] = f.content || '';
  let html = byPath['index.html'] || '';
  const css = byPath['styles.css'] || '';
  const js = byPath['app.js'] || '';
  if (css) {
    const linkRe = /<link[^>]*href=["']\.?\/?styles\.css["'][^>]*>/i;
    if (linkRe.test(html)) {
      html = html.replace(linkRe, () => `<style>\n${css.replace(/<\/style>/gi, '<\\/style>')}\n</style>`);
    } else if (/<\/head>/i.test(html)) {
      html = html.replace(/<\/head>/i, () => `<style>\n${css}\n</style>\n</head>`);
    } else {
      html = `<style>\n${css}\n</style>\n` + html;
    }
  }
  if (js) {
    const scriptRe = /<script[^>]*src=["']\.?\/?app\.js["'][^>]*>\s*<\/script>/i;
    const safeJs = js.replace(/<\/script>/gi, '<\\/script>');
    if (scriptRe.test(html)) {
      html = html.replace(scriptRe, () => `<script>\n${safeJs}\n</script>`);
    } else if (/<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, () => `<script>\n${safeJs}\n</script>\n</body>`);
    } else {
      html += `\n<script>\n${safeJs}\n</script>`;
    }
  }
  return html;
}

export function previewHtmlFor(versionOrFiles) {
  if (versionOrFiles && !Array.isArray(versionOrFiles) && typeof versionOrFiles.previewHtml === 'string' && versionOrFiles.previewHtml.trim()) {
    return versionOrFiles.previewHtml;
  }
  const files = Array.isArray(versionOrFiles)
    ? versionOrFiles
    : (versionOrFiles && Array.isArray(versionOrFiles.files) ? versionOrFiles.files : []);
  return combineFiles(files);
}

export function validateFiles(filesOrVersion, opts) {
  const options = opts || {};
  let files = filesOrVersion;
  let previewHtml = options.previewHtml;
  let serverValidation = options.serverValidation || options.validation;
  if (filesOrVersion && !Array.isArray(filesOrVersion) && Array.isArray(filesOrVersion.files)) {
    files = filesOrVersion.files;
    if (previewHtml === undefined) previewHtml = filesOrVersion.previewHtml;
    if (!serverValidation) serverValidation = filesOrVersion.validation;
  }
  const serverBuilt = (typeof previewHtml === 'string' && previewHtml.trim().length > 0)
    || !!(serverValidation && typeof serverValidation === 'object');
  const byPath = {};
  for (const f of files || []) byPath[f.path] = f.content || '';
  const html = byPath['index.html'] || '';
  const css = byPath['styles.css'] || '';
  const js = byPath['app.js'] || '';
  const checks = [];
  checks.push({
    id: 'structure',
    label: { zh: 'index.html 结构完整', en: 'index.html structure' },
    ok: /<!doctype html>/i.test(html) && /<html[\s>]/i.test(html) && /<\/html>/i.test(html),
  });
  checks.push({
    id: 'css',
    label: { zh: '样式文件有效', en: 'stylesheet valid' },
    ok: !css || (css.split('{').length === css.split('}').length),
  });
  let jsOk = true;
  let jsError = '';
  if (js && !serverBuilt) {
    try {
      // eslint-disable-next-line no-new-func
      new Function(js);
    } catch (err) {
      jsOk = false;
      jsError = String((err && err.message) || err);
    }
  } else if (js && serverBuilt) {
    jsError = 'skipped: server-built preview';
  }
  checks.push({
    id: 'js',
    label: { zh: '脚本语法检查', en: 'JavaScript syntax' },
    ok: jsOk,
    detail: jsError,
  });
  const external = /<(?:script|link)[^>]+(?:src|href)=["']https?:\/\//i.test(html) || /@import\s+url\(["']?https?:/i.test(css);
  checks.push({
    id: 'offline',
    label: { zh: '无外部网络依赖', en: 'no external dependencies' },
    ok: !external,
  });
  return {
    checks,
    ok: checks.every((c) => c.ok),
    passed: checks.filter((c) => c.ok).length,
    total: checks.length,
  };
}
