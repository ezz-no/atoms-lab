import * as todo from './kinds/todo.js';
import * as notes from './kinds/notes.js';
import * as habit from './kinds/habit.js';
import * as pomodoro from './kinds/pomodoro.js';
import * as kanban from './kinds/kanban.js';
import * as expense from './kinds/expense.js';
import * as quiz from './kinds/quiz.js';
import * as landing from './kinds/landing.js';
import { STYLE_LABELS, COLOR_WORDS } from './theme.js';
import { shell } from './kinds/common.js';

export const KIND_MODULES = { todo, notes, habit, pomodoro, kanban, expense, quiz, landing };
export const KIND_IDS = ['todo', 'notes', 'habit', 'pomodoro', 'kanban', 'expense', 'quiz', 'landing'];

const KIND_RULES = [
  { kind: 'kanban', re: /kanban|看板|看版|board|任务板/i },
  { kind: 'pomodoro', re: /pomodoro|番茄|专注计时|focus timer|pomodoro timer|计时器|timer|focus/i },
  { kind: 'habit', re: /habit|习惯|打卡|streak|check-?in/i },
  { kind: 'expense', re: /expense|budget|finance|记账|预算|花销|账单|开支|理财|spending/i },
  { kind: 'quiz', re: /quiz|flashcard|flash card|闪卡|测验|答题|抽认卡|记忆卡/i },
  { kind: 'notes', re: /note|笔记|日记|memo|记事|写作/i },
  { kind: 'landing', re: /landing|官网|落地页|宣传页|portfolio|作品集|个人主页|product page|homepage|网站|site|产品页|落地/i },
  { kind: 'todo', re: /todo|to-do|task|待办|任务|清单|checklist/i },
];

const STYLE_RULES = [
  { style: 'glass', re: /glass|玻璃|毛玻璃|亚克力|frosted/i },
  { style: 'cyber', re: /cyber|赛博|霓虹|neon|终端风|terminal/i },
  { style: 'playful', re: /playful|可爱|活泼|趣味|卡通|圆润|fun\b|friendly/i },
  { style: 'editorial', re: /editorial|杂志|报纸|复古|vintage|文艺|serif/i },
  { style: 'minimal', re: /minimal|极简|简约|简洁|clean|simple/i },
];

const DARK_RE = /dark|暗色|暗黑|深色|夜间|night mode|夜览/i;
const LIGHT_RE = /light mode|light theme|亮色|浅色|明亮|浅色主题/i;

const FEATURE_INFO = {
  search: { zh: '搜索', en: 'search', re: /搜索|search|filter/i },
  priority: { zh: '优先级', en: 'priorities', re: /优先级|优先|priority/i },
  tags: { zh: '标签', en: 'tags', re: /标签|分类|tag|category|categories/i },
  due: { zh: '截止日期', en: 'due dates', re: /截止|到期|due date|deadline|due/i },
  stats: { zh: '统计面板', en: 'stats', re: /统计|图表|数据看板|数据面板|stats|analytics|chart|dashboard/i },
  seed: { zh: '示例数据', en: 'sample data', re: /示例数据|示例|sample data|demo data|seed data|seed/i },
};

const SUPPORTED_FEATURES = {
  todo: ['search', 'priority', 'tags', 'due', 'stats', 'seed'],
  notes: ['search', 'tags', 'stats', 'seed'],
  habit: ['stats', 'seed'],
  pomodoro: ['stats', 'seed'],
  kanban: ['search', 'tags', 'stats', 'seed'],
  expense: ['search', 'tags', 'stats', 'seed'],
  quiz: ['stats', 'seed'],
  landing: [],
};

const REMOVE_RE = /去掉|不要|移除|删除|取消|关闭|隐藏|关掉|no\s|without\s|remove|disable|hide|turn off|drop\s|disable/i;
const SWITCH_KIND_RE = /改成|换成|变成|改为|转成|切换成|做成|switch to|turn (?:it )?into|convert to|make it an?|rebuild as|change (?:it )?to/i;
const REGEN_RE = /重新生成|重新做|再来一版|换一版|regenerate|rebuild|start over|from scratch/i;

function splitSegments(prompt) {
  return String(prompt || '')
    .split(/[,，。;；\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitClauses(segment) {
  return String(segment || '')
    .split(/\s+and\s+|和|以及|并且|另外|同时/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function detectKind(prompt) {
  for (const rule of KIND_RULES) {
    if (rule.re.test(prompt)) return rule.kind;
  }
  return null;
}

export function detectStyle(prompt) {
  let style = null;
  for (const rule of STYLE_RULES) {
    if (rule.re.test(prompt)) { style = rule.style; break; }
  }
  const dark = DARK_RE.test(prompt);
  const light = LIGHT_RE.test(prompt);
  let preferDark = null;
  if (dark) preferDark = true;
  if (light) preferDark = false;
  if (!style && dark) style = 'dark';
  return { style, preferDark };
}

export function detectColor(prompt) {
  const hex = String(prompt).match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  if (hex) return hex[0];
  for (const entry of COLOR_WORDS) {
    const names = entry.slice(0, -1);
    const color = entry[entry.length - 1];
    for (const name of names) {
      if (/^[a-z]+$/i.test(name)) {
        if (new RegExp('\\b' + name + '\\b', 'i').test(prompt)) return color;
      } else if (String(prompt).indexOf(name) !== -1) {
        return color;
      }
    }
  }
  return null;
}

export function parseTitle(prompt) {
  const p = String(prompt || '');
  const quoted = p.match(/(?:标题|名字|名称|title|name|叫|名为|叫做)\s*(?:改为|改成|设为|为|是|:|：)?\s*[「"'“]([^」"'”]{1,24})[」"'”]/i);
  if (quoted) return quoted[1].trim();
  const renamed = p.match(/(?:标题|名字|名称|title|name)\s*(?:改为|改成|设为|为|是|:|：)\s*([^\n，,。]{1,24})/i);
  if (renamed) return renamed[1].trim();
  const called = p.match(/(?:叫做|名为|名叫|called|named)\s+([A-Za-z0-9\u4e00-\u9fff][A-Za-z0-9 \u4e00-\u9fff\-]{0,22})/i);
  if (called) {
    return called[1].trim()
      .replace(/的.*$/, '')
      .replace(/\s+(with|and|using|that|for|which|having|in|on)\b.*$/i, '')
      .trim();
  }
  return null;
}

function detectExplicitLang(prompt) {
  if (/用英文|英文|english/i.test(prompt)) return 'en';
  if (/用中文|中文|chinese|汉语/i.test(prompt)) return 'zh';
  return null;
}

function detectLangNew(prompt) {
  return /[\u4e00-\u9fff]/.test(prompt) ? 'zh' : 'en';
}

const ADD_RE = /加|新增|添加|支持|开启|启用|需要|想要|add|enable|support|include|want|show/i;

function applyFeatureClauses(spec, prompt) {
  const supported = SUPPORTED_FEATURES[spec.kind] || [];
  const segments = splitSegments(prompt);
  for (const segment of segments) {
    const clauses = splitClauses(segment);
    let neg = false;
    for (const clause of clauses) {
      if (REMOVE_RE.test(clause)) neg = true;
      else if (ADD_RE.test(clause)) neg = false;
      for (const feat of Object.keys(FEATURE_INFO)) {
        if (supported.indexOf(feat) === -1) continue;
        if (!FEATURE_INFO[feat].re.test(clause)) continue;
        spec.features[feat] = !neg;
      }
      if (supported.indexOf('seed') !== -1 && /(空白|空数据|不要示例|无示例|empty data|empty state|blank|no sample)/i.test(clause)) {
        spec.features.seed = false;
      }
      if (supported.indexOf('seed') !== -1 && /(示例数据|示例内容|sample data|demo data|seed data)/i.test(clause) && !neg) {
        spec.features.seed = true;
      }
    }
    // delimiter-only segment: carry negation across coordinated clauses is handled in-loop
  }
}

export function defaultFeatures(kind) {
  const meta = KIND_MODULES[kind].meta;
  return Object.assign({}, meta.defaults);
}

export function analyzeCreate(prompt) {
  const text = String(prompt || '').trim();
  const explicitTitle = parseTitle(text);
  const kindText = explicitTitle ? text.replace(explicitTitle, '') : text;
  const kind = detectKind(kindText) || 'todo';
  const meta = KIND_MODULES[kind].meta;
  const styleInfo = detectStyle(kindText);
  const lang = detectLangNew(text);
  const color = detectColor(kindText) || meta.color;
  const title = explicitTitle || meta.title[lang];
  const spec = {
    kind,
    style: styleInfo.style || 'minimal',
    color,
    preferDark: styleInfo.preferDark === null ? ['glass', 'cyber', 'dark'].includes(styleInfo.style) : styleInfo.preferDark,
    lang,
    title,
    features: defaultFeatures(kind),
  };
  applyFeatureClauses(spec, text);
  return spec;
}

export function analyzeUpdate(prompt, prevSpec) {
  const text = String(prompt || '').trim();
  const prev = JSON.parse(JSON.stringify(prevSpec));
  const spec = JSON.parse(JSON.stringify(prevSpec));
  const lang = prev.lang || 'zh';
  const changes = [];

  const titleHit = parseTitle(text);
  const kindText = titleHit ? text.replace(titleHit, '') : text;
  const kindHit = detectKind(kindText);
  if (kindHit && kindHit !== spec.kind && SWITCH_KIND_RE.test(kindText)) {
    spec.kind = kindHit;
    spec.features = defaultFeatures(kindHit);
    spec.title = KIND_MODULES[kindHit].meta.title[lang];
    spec.color = KIND_MODULES[kindHit].meta.color;
    changes.push(lang === 'zh' ? `应用类型改为「${KIND_MODULES[kindHit].meta.title.zh}」` : `app type → ${KIND_MODULES[kindHit].meta.title.en}`);
  }

  const styleInfo = detectStyle(text);
  if (styleInfo.style && styleInfo.style !== spec.style) {
    spec.style = styleInfo.style;
    if (styleInfo.preferDark === null) {
      spec.preferDark = ['glass', 'cyber', 'dark'].includes(styleInfo.style);
    }
    changes.push(lang === 'zh' ? `风格改为${STYLE_LABELS[styleInfo.style].zh}` : `style → ${STYLE_LABELS[styleInfo.style].en}`);
  }
  if (styleInfo.preferDark !== null && styleInfo.preferDark !== spec.preferDark) {
    spec.preferDark = styleInfo.preferDark;
    changes.push(styleInfo.preferDark ? (lang === 'zh' ? '切换为暗色主题' : 'switched to dark theme') : (lang === 'zh' ? '切换为浅色主题' : 'switched to light theme'));
  }

  const color = detectColor(text);
  if (color && color !== spec.color) {
    spec.color = color;
    changes.push(lang === 'zh' ? '更新了主色调' : 'updated the accent color');
  }

  const explicitLang = detectExplicitLang(text);
  if (explicitLang && explicitLang !== spec.lang) {
    spec.lang = explicitLang;
    changes.push(explicitLang === 'zh' ? '界面语言改为中文' : 'interface language → English');
  }

  const newTitle = titleHit;
  if (newTitle && newTitle !== spec.title) {
    spec.title = newTitle;
    changes.push(lang === 'zh' ? `标题改为「${newTitle}」` : `title → “${newTitle}”`);
  }

  applyFeatureClauses(spec, text);
  const after = JSON.parse(JSON.stringify(spec.features));
  for (const feat of Object.keys(FEATURE_INFO)) {
    if (!SUPPORTED_FEATURES[spec.kind] || SUPPORTED_FEATURES[spec.kind].indexOf(feat) === -1) continue;
    if (!!prev.features[feat] !== !!after[feat]) {
      const name = FEATURE_INFO[feat][spec.lang] || FEATURE_INFO[feat].zh;
      if (after[feat]) changes.push((spec.lang === 'zh' ? '新增' : 'added ') + name);
      else changes.push((spec.lang === 'zh' ? '移除' : 'removed ') + name);
    }
  }

  if (REGEN_RE.test(text) && !changes.length) {
    changes.push(spec.lang === 'zh' ? '重新生成了当前应用' : 'regenerated the current app');
  }

  const understood = changes.length > 0;
  let summary = '';
  if (understood) {
    summary = spec.lang === 'zh'
      ? `已更新当前版本：${changes.join('、')}。`
      : `Updated the current version: ${changes.join(', ')}.`;
  }
  return { spec, understood, changes, summary };
}

function featureList(spec) {
  const lang = spec.lang;
  const meta = KIND_MODULES[spec.kind].meta;
  const supported = SUPPORTED_FEATURES[spec.kind] || [];
  const active = supported.filter((k) => k !== 'seed' && spec.features[k]);
  if (lang === 'zh') {
    if (!active.length) return '界面简洁，开箱即用';
    return '支持' + active.map((k) => FEATURE_INFO[k].zh).join('、') + '，数据保存在浏览器本地';
  }
  if (!active.length) return 'a clean, ready-to-use interface';
  return 'with ' + active.map((k) => FEATURE_INFO[k].en).join(', ') + ' — all data saved locally in the browser';
}

export function buildPlan(spec) {
  const lang = spec.lang;
  const meta = KIND_MODULES[spec.kind].meta;
  const styleName = STYLE_LABELS[spec.style][lang] || spec.style;
  if (lang === 'zh') {
    return [
      `分析需求：识别为「${meta.title.zh}」应用，${styleName}风格，界面语言中文`,
      '设计数据模型与页面结构，确定交互细节',
      '生成 index.html / styles.css / app.js',
      '校验代码结构并构建实时预览',
    ];
  }
  return [
    `Analyze request: ${meta.title.en}, ${styleName} style, English UI`,
    'Design the data model and page structure',
    'Generate index.html / styles.css / app.js',
    'Validate the files and build the live preview',
  ];
}

export function generateOfflineProject(spec, opts = {}) {
  const mod = KIND_MODULES[spec.kind] || KIND_MODULES.todo;
  const meta = mod.meta;
  const lang = spec.lang || 'zh';
  const title = spec.title || meta.title[lang];
  const tagline = spec.tagline || meta.tagline[lang];
  const projectId = opts.projectId || 'preview';
  const ctx = {
    lang,
    title,
    tagline,
    mark: meta.mark,
    storageKey: 'atomslab:app:' + projectId,
    spec,
  };
  const out = mod.build(spec, ctx);
  const indexHtml = wrapHtml(spec, ctx, out.body);
  const finalFiles = [
    { path: 'index.html', content: indexHtml },
    { path: 'styles.css', content: out.css },
    { path: 'app.js', content: out.js },
  ];
  const summary = lang === 'zh'
    ? `已完成「${title}」应用：${featureList(spec)}。你可以在右侧预览，也可以继续告诉我需要调整的地方。`
    : `Built “${title}”: ${featureList(spec)}. Check the live preview on the right, or tell me what to change next.`;
  return {
    files: finalFiles,
    summary,
    plan: buildPlan(spec),
    title,
    tagline,
  };
}

function wrapHtml(spec, ctx, body) {
  return shell(spec, ctx, { body: body || '' });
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

export function validateFiles(files) {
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
  if (js) {
    try {
      // eslint-disable-next-line no-new-func
      new Function(js);
    } catch (err) {
      jsOk = false;
      jsError = String(err && err.message || err);
    }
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

export function suggestionsFor(spec) {
  if (!spec) return [];
  const lang = spec.lang || 'zh';
  const out = [];
  const supported = SUPPORTED_FEATURES[spec.kind] || [];
  const addLabels = {
    search: ['添加搜索', 'Add search'],
    priority: ['加上优先级', 'Add priorities'],
    tags: ['加上标签', 'Add tags'],
    due: ['加上截止日期', 'Add due dates'],
    stats: ['加上统计面板', 'Add stats'],
    seed: ['添加示例数据', 'Add sample data'],
  };
  for (const feat of supported) {
    if (feat === 'priority' && spec.kind !== 'todo') continue;
    if (!spec.features[feat] && out.length < 2) {
      out.push({ label: addLabels[feat][lang === 'zh' ? 0 : 1], prompt: addLabels[feat][lang === 'zh' ? 0 : 1] });
    }
  }
  const stylePrompts = [
    { style: 'editorial', zh: '试试杂志风', en: 'Try editorial style' },
    { style: 'playful', zh: '试试活泼风格', en: 'Try a playful style' },
    { style: 'glass', zh: '试试玻璃拟态', en: 'Try glassmorphism' },
    { style: 'cyber', zh: '试试赛博风', en: 'Try cyber style' },
    { style: 'minimal', zh: '换成极简风格', en: 'Use minimal style' },
    { style: 'dark', zh: '换成暗色主题', en: 'Switch to dark theme' },
  ];
  const altStyle = stylePrompts.find((s) => s.style !== spec.style);
  if (altStyle && out.length < 4) out.push({ label: altStyle[lang === 'zh' ? 'zh' : 'en'], prompt: altStyle[lang === 'zh' ? 'zh' : 'en'] });
  const darkDefault = ['glass', 'cyber', 'dark'].includes(spec.style) || spec.preferDark;
  if (!darkDefault && out.length < 4) {
    out.push({ label: lang === 'zh' ? '换成暗色主题' : 'Switch to dark theme', prompt: lang === 'zh' ? '换成暗色主题' : 'Switch to dark theme' });
  } else if (darkDefault && out.length < 4) {
    out.push({ label: lang === 'zh' ? '换成浅色主题' : 'Switch to light theme', prompt: lang === 'zh' ? '换成浅色主题' : 'Switch to light theme' });
  }
  if (spec.color !== '#2563eb' && out.length < 4) {
    out.push({ label: lang === 'zh' ? '试试蓝色' : 'Try blue', prompt: lang === 'zh' ? '试试蓝色' : 'Try blue' });
  }
  return out.slice(0, 4);
}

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

export function kindMeta(kind) {
  return (KIND_MODULES[kind] || KIND_MODULES.todo).meta;
}

export function languageFromPrompt(prompt) {
  return detectLangNew(prompt);
}

export function supportedFeatures(kind) {
  return SUPPORTED_FEATURES[kind] || [];
}
