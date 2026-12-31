export const PROVIDERS = {
  opencode: {
    name: { zh: 'OpenCode', en: 'OpenCode' },
    baseUrl: 'https://api.roroll.fun/opencode',
    model: 'deepseek-v4.1-flash',
    models: [
      'deepseek-v4.1-flash',
      'deepseek-v4.1-flash-fast',
      'deepseek-v4-pro',
      'glm-5.3',
      'glm-5.3-flash',
      'glm-5.3-fast',
      'glm-5.4',
      'kimi-k3',
      'kimi-k3.1-pro',
      'kimi-k3.1-pro-fast',
      'kimi-k3.2-flash',
      'mimo-v2.6-flash',
      'mimo-v2.6-pro',
      'minimax-m3.1-flash',
      'minimax-m4',
      'hy4-flash',
      'iceman-contributor-free',
      'longcat-2.5',
      'step-5',
      'beam-contributor',
    ],
  },
  openai: {
    name: { zh: 'OpenAI', en: 'OpenAI' },
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'o4-mini'],
  },
  deepseek: {
    name: { zh: 'DeepSeek', en: 'DeepSeek' },
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  openrouter: {
    name: { zh: 'OpenRouter', en: 'OpenRouter' },
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-sonnet-4', 'deepseek/deepseek-chat'],
  },
  custom: {
    name: { zh: '自定义（OpenAI 兼容）', en: 'Custom (OpenAI-compatible)' },
    baseUrl: '',
    model: '',
    models: [],
  },
};

export const REQUEST_TIMEOUT_MS = 180000;

export const ATOMS_SERVER_BASE = 'https://api.roroll.fun/api/atoms';
export const ATOMS_OVERALL_TIMEOUT_MS = 300000;
export const ATOMS_POLL_INTERVAL_MS = 2500;
export const ATOMS_POLL_429_RETRIES = 5;

const ATOMS_ERROR_MESSAGES = {
  invalid_request: '请求参数无效，请检查输入后重试。',
  prompt_too_long: '描述内容过长（最多 2000 字符），请精简后重试。',
  payload_too_large: '提交内容过大（文件或历史记录超出限制），请精简后重试。',
  rate_limited: '请求过于频繁，请稍等片刻再重试。',
  busy: '生成服务正忙，请稍后重试。',
  daily_limit: '今日生成次数已达上限，请明天再试，或改用自带模型 Key。',
  not_found: '任务不存在或已过期，请重新生成。',
  disabled: '服务端生成功能当前已关闭，请在设置中改用自带模型 Key。',
  expired: '任务已过期，请重新生成。',
  internal: '服务端内部错误，请稍后重试。',
  timeout: '生成超时，请稍后重试。',
  network: '无法连接生成服务，请检查网络或服务端地址。',
  invalid_response: '服务端返回了无效响应，请稍后重试。',
  invalid_result: '服务端返回的产物无效，请重试。',
  app_not_found: '该作品不存在或已被移除。',
};

export function atomsErrorMessage(code, detail) {
  const key = String(code || '');
  const base = ATOMS_ERROR_MESSAGES[key];
  if (base) return base;
  if (detail) return '生成服务请求失败：' + String(detail);
  return '生成服务请求失败。';
}

export function makeAtomsError(code, status, detail) {
  const err = new Error(atomsErrorMessage(code, detail));
  err.name = 'AtomsServerError';
  err.code = code || 'internal';
  err.status = status || 0;
  err.detail = detail ? String(detail) : '';
  return err;
}

export function normalizeAtomsBase(baseUrl) {
  const base = String(baseUrl || ATOMS_SERVER_BASE).trim();
  return (base || ATOMS_SERVER_BASE).replace(/\/+$/, '');
}

function atomsCodeFromStatus(status) {
  if (status === 400) return 'invalid_request';
  if (status === 404) return 'not_found';
  if (status === 413) return 'payload_too_large';
  if (status === 429) return 'rate_limited';
  return 'internal';
}

function makeAbortError() {
  const err = new Error('Aborted');
  err.name = 'AbortError';
  return err;
}

function isAbortError(err, signal) {
  return !!(signal && signal.aborted) || !!(err && (err.name === 'AbortError' || err.code === 'ABORT_ERR'));
}

async function atomsFetchJson(url, options, signal, retryOpts) {
  const max429Retries = retryOpts && retryOpts.max429Retries ? retryOpts.max429Retries : 0;
  const baseDelayMs = retryOpts && retryOpts.baseDelayMs ? retryOpts.baseDelayMs : 2000;
  for (let attempt = 0; attempt <= max429Retries; attempt++) {
    let text = '';
    try {
      let res;
      try {
        res = await fetch(url, Object.assign({}, options, { signal }));
        text = await res.text();
      } catch (err) {
        if (isAbortError(err, signal)) throw makeAbortError();
        throw makeAtomsError('network', 0, (err && err.message) || String(err));
      }
      let payload = null;
      try { payload = text ? JSON.parse(text) : null; } catch (e) {}
      if (!res.ok || (payload && payload.ok === false)) {
        const errObj = payload && payload.error && typeof payload.error === 'object' ? payload.error : {};
        const code = errObj.code || atomsCodeFromStatus(res.status);
        const detail = errObj.message || (typeof (payload && payload.error) === 'string' ? payload.error : '') || text.slice(0, 200);
        if (res.status === 429 && code === 'rate_limited' && attempt < max429Retries) {
          await abortableSleep(Math.min(baseDelayMs * Math.pow(2, attempt), 12000), signal);
          continue;
        }
        throw makeAtomsError(code, res.status, detail);
      }
      if (!payload || typeof payload !== 'object') {
        throw makeAtomsError('invalid_response', res.status, 'invalid JSON response');
      }
      return payload;
    } catch (err) {
      if (err && err.name === 'AtomsServerError') throw err;
      if (isAbortError(err, signal)) throw makeAbortError();
      throw makeAtomsError('network', 0, (err && err.message) || String(err));
    }
  }
}

export async function submitAtomsTask({ baseUrl, prompt, files, history, lang, signal, retryBaseMs } = {}) {
  const base = normalizeAtomsBase(baseUrl);
  const body = { prompt: String(prompt == null ? '' : prompt) };
  if (lang === 'zh' || lang === 'en') body.lang = lang;
  if (Array.isArray(files) && files.length) {
    body.files = files
      .filter((f) => f && typeof f.path === 'string' && typeof f.content === 'string')
      .map((f) => ({ path: f.path, content: f.content }));
  }
  if (Array.isArray(history) && history.length) {
    body.history = history
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .map((m) => ({ role: m.role, content: m.content }));
  }
  const payload = await atomsFetchJson(base + '/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, signal, { max429Retries: 2, baseDelayMs: Number(retryBaseMs) > 0 ? Number(retryBaseMs) : 3000 });
  if (!payload.task_id || typeof payload.task_id !== 'string') {
    throw makeAtomsError('invalid_response', 202, 'missing task_id');
  }
  return { taskId: payload.task_id, status: payload.status || 'queued' };
}

export async function pollAtomsTask({ baseUrl, taskId, signal, retryBaseMs } = {}) {
  const base = normalizeAtomsBase(baseUrl);
  if (!taskId) throw makeAtomsError('invalid_request', 400, 'missing task_id');
  const payload = await atomsFetchJson(base + '/tasks/' + encodeURIComponent(String(taskId)), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  }, signal, { max429Retries: ATOMS_POLL_429_RETRIES, baseDelayMs: Number(retryBaseMs) > 0 ? Number(retryBaseMs) : 2000 });
  const status = typeof payload.status === 'string' ? payload.status : 'unknown';
  let error = payload.error && typeof payload.error === 'object' ? payload.error : null;
  if (status === 'expired' && !error) error = { code: 'expired', message: 'task expired' };
  return {
    taskId: payload.task_id || String(taskId),
    status,
    stage: typeof payload.stage === 'string' ? payload.stage : '',
    progress: payload.progress && typeof payload.progress === 'object' ? payload.progress : {},
    result: payload.result && typeof payload.result === 'object' ? payload.result : null,
    error,
  };
}

function abortableSleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (!ms || ms <= 0) { resolve(); return; }
    if (signal && signal.aborted) { reject(makeAbortError()); return; }
    let timer = null;
    const onAbort = () => {
      clearTimeout(timer);
      reject(makeAbortError());
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    timer = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
  });
}

export async function runAtomsTask({
  baseUrl,
  prompt,
  files,
  history,
  lang,
  signal,
  onEvent,
  overallTimeoutMs = ATOMS_OVERALL_TIMEOUT_MS,
  pollIntervalMs = ATOMS_POLL_INTERVAL_MS,
} = {}) {
  const emit = (event) => { try { if (onEvent) onEvent(event); } catch (e) {} };
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    try { controller.abort(); } catch (e) {}
  }, Math.max(1, overallTimeoutMs));
  const forwardAbort = () => { try { controller.abort(); } catch (e) {} };
  if (signal) {
    if (signal.aborted) forwardAbort();
    else signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const submitted = await submitAtomsTask({
      baseUrl, prompt, files, history, lang, signal: controller.signal,
    });
    emit({ type: 'submitted', taskId: submitted.taskId, status: submitted.status, stage: 'prepare' });
    let taskId = submitted.taskId;
    while (true) {
      if (controller.signal.aborted) throw makeAbortError();
      const task = await pollAtomsTask({ baseUrl, taskId, signal: controller.signal });
      taskId = task.taskId || taskId;
      emit({
        type: 'progress',
        taskId,
        status: task.status,
        stage: task.stage,
        progress: task.progress,
      });
      if (task.status === 'succeeded') {
        return {
          taskId,
          status: task.status,
          stage: task.stage,
          progress: task.progress,
          result: task.result,
        };
      }
      if (task.status === 'failed' || task.status === 'expired') {
        const code = (task.error && task.error.code) || (task.status === 'expired' ? 'expired' : 'internal');
        const detail = (task.error && task.error.message) || task.status;
        throw makeAtomsError(code, 200, detail);
      }
      await abortableSleep(pollIntervalMs, controller.signal);
    }
  } catch (err) {
    if (err && err.name === 'AtomsServerError') throw err;
    if (timedOut) throw makeAtomsError('timeout', 0, 'overall timeout');
    if (isAbortError(err, signal)) throw makeAbortError();
    if (isAbortError(err, controller.signal)) {
      if (timedOut) throw makeAtomsError('timeout', 0, 'overall timeout');
      throw makeAbortError();
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', forwardAbort);
  }
}

export async function listAtomsApps({ baseUrl, limit = 20, offset = 0, signal } = {}) {
  const base = normalizeAtomsBase(baseUrl);
  const qs = new URLSearchParams();
  if (limit) qs.set('limit', String(limit));
  if (offset) qs.set('offset', String(offset));
  const q = qs.toString();
  const payload = await atomsFetchJson(base + '/apps' + (q ? '?' + q : ''), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  }, signal);
  const apps = Array.isArray(payload.apps) ? payload.apps : [];
  return {
    apps,
    total: Number(payload.total) || apps.length,
    limit: Number(payload.limit) || Number(limit) || 20,
    offset: Number(payload.offset) || Number(offset) || 0,
  };
}

export async function getAtomsApp({ baseUrl, id, signal } = {}) {
  if (!id) throw makeAtomsError('invalid_request', 400, 'missing app id');
  const base = normalizeAtomsBase(baseUrl);
  const payload = await atomsFetchJson(base + '/apps/' + encodeURIComponent(String(id)), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  }, signal);
  const app = payload && payload.app && typeof payload.app === 'object' ? payload.app : payload;
  if (!app || typeof app !== 'object' || !app.id) {
    throw makeAtomsError('invalid_response', 200, 'invalid app detail');
  }
  return app;
}

export async function registerAtomsRuntime({ baseUrl, id, version, html, files, signal } = {}) {
  const base = normalizeAtomsBase(baseUrl);
  const body = {};
  if (id) body.id = String(id);
  if (version) body.version = String(version);
  if (typeof html === 'string' && html.trim()) body.html = html;
  if (Array.isArray(files) && files.length) body.files = files;
  if (!body.html && !body.files) throw makeAtomsError('invalid_request', 400, 'html or files required');
  const payload = await atomsFetchJson(base + '/runtime', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, signal);
  if (!payload || payload.ok === false || !payload.runtime_url) {
    throw makeAtomsError('invalid_response', 200, 'invalid runtime response');
  }
  return { id: payload.id || '', runtimeUrl: payload.runtime_url, running: !!payload.running };
}

export function llmConfigured(settings) {
  const llm = settings && settings.llm;
  return !!(llm && llm.apiKey && llm.baseUrl && llm.model);
}

function opencodeSessionId() {
  try {
    let id = globalThis.localStorage && globalThis.localStorage.getItem('atoms-opencode-session');
    if (!id) {
      id = globalThis.crypto && globalThis.crypto.randomUUID
        ? globalThis.crypto.randomUUID()
        : 'atoms-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      if (globalThis.localStorage) globalThis.localStorage.setItem('atoms-opencode-session', id);
    }
    return id;
  } catch (e) {
    return 'atoms-' + Math.random().toString(36).slice(2);
  }
}

export async function chatCompletion({ settings, messages, tools, signal, timeoutMs = REQUEST_TIMEOUT_MS }) {
  const llm = settings && settings.llm;
  if (!llm || !llm.baseUrl || !llm.model) throw new Error('Model endpoint is not configured');
  const base = String(llm.baseUrl || '').replace(/\/+$/, '');
  const url = base + '/chat/completions';
  const isOpencodeGo = /opencode\.ai|\/opencode(?:\/|$)|(?:zen|inference)\/go/.test(base);
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + (llm.apiKey || ''),
  };
  if (isOpencodeGo) headers['x-opencode-session'] = opencodeSessionId();
  const body = {
    model: llm.model,
    temperature: 0.4,
    messages,
  };
  if (Array.isArray(tools) && tools.length) {
    body.tools = tools;
    body.tool_choice = 'auto';
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    try { controller.abort(); } catch (e) {}
  }, timeoutMs);
  const forwardAbort = () => { try { controller.abort(); } catch (e) {} };
  if (signal) {
    if (signal.aborted) forwardAbort();
    else signal.addEventListener('abort', forwardAbort, { once: true });
  }

  let text = '';
  try {
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      text = await res.text();
    } catch (err) {
      if (timedOut) throw new Error('Model request timed out after ' + Math.round(timeoutMs / 1000) + 's');
      if ((signal && signal.aborted) || (err && err.name === 'AbortError')) {
        const abortErr = new Error('Aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      throw new Error('Network error or CORS blocked while calling ' + url + '. Check the base URL and that your provider allows browser requests.');
    }
    if (!res.ok) {
      let msg = text.slice(0, 320);
      try {
        const j = JSON.parse(text);
        msg = (j.error && (j.error.message || j.error)) || msg;
      } catch (e) {}
      throw new Error('Model API error (' + res.status + '): ' + msg);
    }
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', forwardAbort);
  }

  let payload;
  try { payload = JSON.parse(text); } catch (e) { throw new Error('Model API returned invalid JSON'); }
  const message = payload && payload.choices && payload.choices[0] && payload.choices[0].message;
  if (!message || typeof message !== 'object') throw new Error('Model response did not include a message');
  return message;
}
