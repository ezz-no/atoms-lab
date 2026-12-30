import { uid, compressText, decompressText } from './util.js';
import { previewHtmlFor } from './catalog.js';
import { ATOMS_SERVER_BASE } from './llm.js';

const DB_KEY = 'atomslab.db.v1';
const SETTINGS_KEY = 'atomslab.settings.v1';
export const SHARE_PAYLOAD_MAX = 8000;

export function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.projects)) return data;
    }
  } catch (e) {}
  return { version: 1, projects: [] };
}

function tryWriteDB(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    return true;
  } catch (e) {
    return false;
  }
}

function activeVersionOfProject(project) {
  if (!project || !Array.isArray(project.versions) || !project.versions.length) return null;
  return project.versions.find((v) => v.id === project.activeVersionId) || project.versions[project.versions.length - 1] || null;
}

function versionOrder(project, version) {
  return Number(version.createdAt) || Number(version.idx) || 0;
}

function collectVersions(db, predicate) {
  const list = [];
  for (const project of (db && Array.isArray(db.projects) ? db.projects : [])) {
    if (!project || !Array.isArray(project.versions)) continue;
    const active = activeVersionOfProject(project);
    for (const version of project.versions) {
      if (!version || (active && version.id === active.id)) continue;
      if (predicate && !predicate(version)) continue;
      list.push({ project, version });
    }
  }
  list.sort((a, b) => versionOrder(a.project, a.version) - versionOrder(b.project, b.version));
  return list;
}

export function saveDBWithReport(db) {
  if (tryWriteDB(db)) return { ok: true, degraded: false, strippedPreview: 0, trimmedVersions: 0 };
  let strippedPreview = 0;
  let trimmedVersions = 0;
  while (true) {
    const list = collectVersions(db, (v) => typeof v.previewHtml === 'string' && v.previewHtml.length > 0);
    if (!list.length) break;
    list[0].version.previewHtml = '';
    strippedPreview += 1;
    if (tryWriteDB(db)) return { ok: true, degraded: true, strippedPreview, trimmedVersions };
  }
  while (true) {
    const list = collectVersions(db);
    if (!list.length) break;
    const victim = list[0];
    victim.project.versions = victim.project.versions.filter((v) => v.id !== victim.version.id);
    trimmedVersions += 1;
    if (tryWriteDB(db)) return { ok: true, degraded: true, strippedPreview, trimmedVersions };
  }
  let strippedActive = 0;
  for (const project of (db && Array.isArray(db.projects) ? db.projects : [])) {
    if (!project) continue;
    const active = activeVersionOfProject(project);
    if (!active || typeof active.previewHtml !== 'string' || !active.previewHtml.length) continue;
    active.previewHtml = '';
    strippedActive += 1;
    strippedPreview += 1;
    if (tryWriteDB(db)) return { ok: true, degraded: true, strippedPreview, trimmedVersions };
  }
  return { ok: false, degraded: true, strippedPreview, trimmedVersions };
}

export function saveDB(db) {
  return saveDBWithReport(db).ok;
}

export function loadSettings() {
  const defaults = {
    theme: 'light',
    uiLang: '',
    llm: {
      provider: 'opencode',
      baseUrl: 'https://api.roroll.fun/opencode',
      model: 'deepseek-v4.1-flash',
      apiKey: '',
    },
    server: {
      enabled: true,
      baseUrl: ATOMS_SERVER_BASE,
    },
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === 'object') {
        const server = Object.assign({}, defaults.server, s.server || {});
        return {
          theme: s.theme === 'dark' ? 'dark' : 'light',
          uiLang: s.uiLang === 'zh' || s.uiLang === 'en' ? s.uiLang : '',
          llm: Object.assign({}, defaults.llm, s.llm || {}),
          server: {
            enabled: server.enabled !== false,
            baseUrl: typeof server.baseUrl === 'string' && server.baseUrl.trim() ? server.baseUrl.trim() : defaults.server.baseUrl,
          },
        };
      }
    }
  } catch (e) {}
  return defaults;
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch (e) {
    return false;
  }
}

export function createProject(idea, lang) {
  const now = Date.now();
  return {
    id: uid('p'),
    title: idea ? String(idea).slice(0, 28) : '',
    idea: idea || '',
    lang: lang || 'en',
    createdAt: now,
    updatedAt: now,
    activeVersionId: null,
    versions: [],
    messages: [],
    history: [],
  };
}

export function getProject(db, id) {
  return db.projects.find((p) => p.id === id) || null;
}

export function activeVersion(project) {
  if (!project) return null;
  return project.versions.find((v) => v.id === project.activeVersionId) || project.versions[project.versions.length - 1] || null;
}

export function addMessage(project, role, content, meta) {
  const msg = {
    id: uid('m'),
    role,
    content,
    createdAt: Date.now(),
    meta: meta || null,
  };
  project.messages.push(msg);
  project.updatedAt = Date.now();
  return msg;
}

export function appendVersion(project, payload) {
  const idx = project.versions.reduce((m, v) => Math.max(m, v.idx || 0), 0) + 1;
  const version = {
    id: uid('v'),
    idx,
    prompt: payload.prompt || '',
    summary: payload.summary || '',
    plan: payload.plan || [],
    files: payload.files || [],
    spec: payload.spec || null,
    source: payload.source || 'forge',
    model: payload.model || '',
    previewHtml: typeof payload.previewHtml === 'string' ? payload.previewHtml : '',
    runtimeUrl: typeof payload.runtimeUrl === 'string' ? payload.runtimeUrl : '',
    runtimeId: typeof payload.runtimeId === 'string' ? payload.runtimeId : '',
    validation: payload.validation && typeof payload.validation === 'object' ? payload.validation : null,
    meta: payload.meta && typeof payload.meta === 'object' ? payload.meta : null,
    createdAt: Date.now(),
  };
  project.versions.push(version);
  project.activeVersionId = version.id;
  if (version.spec) {
    project.lang = version.spec.lang || project.lang;
    if (version.spec.title) project.title = version.spec.title;
  } else if (payload.title) {
    project.title = payload.title;
  }
  project.updatedAt = Date.now();
  return version;
}

export function restoreVersion(project, versionId) {
  if (!project.versions.some((v) => v.id === versionId)) return false;
  project.activeVersionId = versionId;
  project.updatedAt = Date.now();
  return true;
}

export function renameProject(project, title) {
  const clean = String(title || '').trim().slice(0, 60);
  if (!clean) return;
  project.title = clean;
  project.updatedAt = Date.now();
}

export function deleteProject(db, id) {
  db.projects = db.projects.filter((p) => p.id !== id);
}

export function exportStandaloneHtml(version) {
  if (!version) return '';
  return previewHtmlFor(version);
}

export async function encodeShare(project, version) {
  const basePayload = {
    v: 1,
    title: version.spec && version.spec.title ? version.spec.title : project.title,
    summary: version.summary || '',
    spec: version.spec || null,
    files: version.files || [],
  };
  if (version.validation && typeof version.validation === 'object') {
    basePayload.validation = version.validation;
  }
  if (typeof version.runtimeUrl === 'string' && version.runtimeUrl) {
    basePayload.runtimeUrl = version.runtimeUrl;
  }
  if (typeof version.runtimeId === 'string' && version.runtimeId) {
    basePayload.runtimeId = version.runtimeId;
  }
  const hasPreview = typeof version.previewHtml === 'string' && version.previewHtml.length > 0;
  if (hasPreview) basePayload.previewHtml = version.previewHtml;
  let encoded = await compressText(JSON.stringify(basePayload));
  if (hasPreview && encoded.length > SHARE_PAYLOAD_MAX) {
    const degraded = {
      v: 1,
      title: basePayload.title,
      summary: basePayload.summary,
      spec: basePayload.spec,
      files: basePayload.files,
      preview_degraded: true,
    };
    if (basePayload.validation) degraded.validation = basePayload.validation;
    if (basePayload.runtimeUrl) degraded.runtimeUrl = basePayload.runtimeUrl;
    if (basePayload.runtimeId) degraded.runtimeId = basePayload.runtimeId;
    encoded = await compressText(JSON.stringify(degraded));
  }
  return encoded;
}

export function decodeShareObject(data) {
  if (!data || data.v !== 1 || !Array.isArray(data.files) || !data.files.some((f) => f.path === 'index.html')) {
    throw new Error('Invalid share payload');
  }
  if (typeof data.previewHtml !== 'string') data.previewHtml = '';
  if (data.validation && typeof data.validation !== 'object') data.validation = null;
  data.preview_degraded = data.preview_degraded === true;
  return data;
}

export async function decodeShare(payload) {
  const json = await decompressText(payload);
  return decodeShareObject(JSON.parse(json));
}

export function validateImportedProject(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (!obj.title || !Array.isArray(obj.files) || !obj.files.some((f) => f.path === 'index.html')) return null;
  return {
    title: String(obj.title).slice(0, 60),
    summary: obj.summary ? String(obj.summary) : '',
    spec: obj.spec && typeof obj.spec === 'object' ? obj.spec : null,
    files: obj.files.filter((f) => f && typeof f.path === 'string' && typeof f.content === 'string')
      .map((f) => ({ path: f.path, content: f.content })),
    previewHtml: typeof obj.previewHtml === 'string' ? obj.previewHtml : '',
    validation: obj.validation && typeof obj.validation === 'object' ? obj.validation : null,
    preview_degraded: obj.preview_degraded === true,
  };
}

// publicAppToImport 把作品广场详情转成可导入项目载荷（复用 decodeShareObject 规范化 +
// validateImportedProject 校验；previewHtml 缺失时降级并用 files 重建预览）。
export function publicAppToImport(detail) {
  if (!detail || typeof detail !== 'object') return null;
  const prompt = typeof detail.prompt === 'string' ? detail.prompt.trim() : '';
  const lang = detail.lang === 'zh' || detail.lang === 'en'
    ? detail.lang
    : (/[\u4e00-\u9fff]/.test(prompt) ? 'zh' : 'en');
  const title = (prompt || (lang === 'zh' ? '广场作品' : 'Gallery app')).slice(0, 60);
  const previewHtml = typeof detail.preview_html === 'string' ? detail.preview_html : '';
  const raw = {
    v: 1,
    title,
    summary: lang === 'zh' ? '已从作品广场复刻该应用。' : 'Remixed from the public gallery.',
    spec: { title, lang, provider: 'atoms-gallery' },
    files: Array.isArray(detail.files) ? detail.files : [],
    previewHtml,
    validation: detail.validation && typeof detail.validation === 'object' ? detail.validation : null,
    preview_degraded: !previewHtml.trim(),
  };
  let imported = null;
  try {
    const data = decodeShareObject(raw);
    imported = validateImportedProject(data);
  } catch (e) {
    return null;
  }
  if (!imported || !imported.files.some((f) => f.path === 'index.html')) return null;
  if (detail.meta && typeof detail.meta === 'object') imported.meta = detail.meta;
  return imported;
}
