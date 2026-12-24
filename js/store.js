import { uid, compressText, decompressText } from './util.js';
import { combineFiles } from './catalog.js';

const DB_KEY = 'atomslab.db.v1';
const SETTINGS_KEY = 'atomslab.settings.v1';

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

export function saveDB(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadSettings() {
  const defaults = {
    theme: 'light',
    uiLang: '',
    llm: {
      provider: 'opencode',
      baseUrl: globalThis.__ATOMS_RELAY__ ? '/inference/go/openai/v1' : 'https://opencode.ai/inference/go/openai/v1',
      model: 'deepseek-v4.1-flash',
      apiKey: '',
    },
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === 'object') {
        return {
          theme: s.theme === 'dark' ? 'dark' : 'light',
          uiLang: s.uiLang === 'zh' || s.uiLang === 'en' ? s.uiLang : '',
          llm: Object.assign({}, defaults.llm, s.llm || {}),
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
  return combineFiles(version.files);
}

export async function encodeShare(project, version) {
  const payload = {
    v: 1,
    title: version.spec && version.spec.title ? version.spec.title : project.title,
    summary: version.summary || '',
    spec: version.spec || null,
    files: version.files || [],
  };
  const json = JSON.stringify(payload);
  return await compressText(json);
}

export async function decodeShare(payload) {
  const json = await decompressText(payload);
  const data = JSON.parse(json);
  if (!data || data.v !== 1 || !Array.isArray(data.files) || !data.files.some((f) => f.path === 'index.html')) {
    throw new Error('Invalid share payload');
  }
  return data;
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
  };
}
