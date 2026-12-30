import * as catalog from './catalog.js';
import * as llm from './llm.js';

export const ALLOWED_PATHS = ['index.html', 'styles.css', 'app.js'];
export const MAX_ROUNDS = 8;
export const MAX_HISTORY_MESSAGES = 12;

const TARGET_LANG = { zh: 'Chinese (Simplified)', en: 'English' };

export const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Create or overwrite one file in the app workspace. Allowed paths: index.html, styles.css, app.js. Always send the complete file content.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', enum: ALLOWED_PATHS },
          content: { type: 'string', description: 'Complete file content.' },
        },
        required: ['path', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_file',
      description: 'Delete one file from the app workspace. index.html cannot be deleted.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', enum: ALLOWED_PATHS },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'validate_app',
      description: 'Run static validation on the current workspace files (HTML structure, CSS braces, JavaScript syntax, external dependencies). Call it after edits and fix reported failures.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
];

export function createWorkspace(files) {
  const map = new Map();
  for (const f of files || []) {
    if (f && ALLOWED_PATHS.includes(f.path) && typeof f.content === 'string') map.set(f.path, f.content);
  }
  return map;
}

export function workspaceFiles(workspace) {
  return ALLOWED_PATHS.filter((p) => workspace.has(p)).map((p) => ({ path: p, content: workspace.get(p) }));
}

export function buildSystemPrompt({ files, lang }) {
  const target = TARGET_LANG[lang] || TARGET_LANG.en;
  const lines = [
    "You are the Atoms Lab coding agent. You build and edit a small static web app in the user's browser workspace by calling tools.",
    '',
    'Rules:',
    '- Edit workspace files only through the tools. Never paste file contents into chat replies.',
    '- The workspace holds at most three files: index.html, styles.css, app.js. index.html must exist and render the app; it may reference styles.css and app.js with relative paths.',
    '- Use vanilla HTML, CSS and JavaScript only. No external CDNs, fonts, images, ES module imports or network requests.',
    '- Implement the request completely and interactively. Persist app state in localStorage (wrap storage calls in try/catch). Be responsive and support light and dark themes via a [data-theme="dark"] selector with a visible toggle.',
    '- Write all user-facing app copy in ' + target + '.',
    '- Workflow: change files with write_file, then call validate_app, fix any failures, and repeat until validation passes. Then stop calling tools and reply with a short plain-text summary of what you changed. Do not return JSON.',
    '- When editing an existing app, keep unrelated behavior intact and send the full content of every file you write.',
    '',
  ];
  const list = files || [];
  if (!list.length) {
    lines.push('Current workspace: empty. Create index.html, styles.css and app.js from scratch.');
  } else {
    lines.push('Current workspace files:');
    for (const f of list) {
      lines.push('--- FILE: ' + f.path + ' ---');
      lines.push(f.content);
      lines.push('--- END FILE: ' + f.path + ' ---');
    }
  }
  return lines.join('\n');
}

export function buildInitialMessages({ history, files, prompt, lang }) {
  const messages = [{ role: 'system', content: buildSystemPrompt({ files, lang }) }];
  const prior = Array.isArray(history) ? history.slice(-MAX_HISTORY_MESSAGES) : [];
  for (const m of prior) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;
    if (typeof m.content !== 'string' || !m.content.trim()) continue;
    messages.push({ role: m.role, content: m.content });
  }
  messages.push({ role: 'user', content: String(prompt || '') });
  return messages;
}

function parseArgs(rawArgs) {
  if (rawArgs == null || rawArgs === '') return {};
  if (typeof rawArgs === 'object') return rawArgs;
  try {
    const parsed = JSON.parse(String(rawArgs));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (e) {
    return null;
  }
}

export function executeTool(name, rawArgs, workspace) {
  const args = parseArgs(rawArgs);
  if (!args) return { ok: false, error: 'Invalid JSON arguments.' };
  if (name === 'write_file') {
    const path = String(args.path || '');
    if (!ALLOWED_PATHS.includes(path)) {
      return { ok: false, error: 'Unsupported path: ' + path + '. Allowed: ' + ALLOWED_PATHS.join(', ') };
    }
    if (typeof args.content !== 'string') return { ok: false, error: 'content must be a string.' };
    workspace.set(path, args.content);
    return {
      ok: true,
      path,
      lines: args.content.split('\n').length,
      bytes: new TextEncoder().encode(args.content).length,
    };
  }
  if (name === 'delete_file') {
    const path = String(args.path || '');
    if (!ALLOWED_PATHS.includes(path)) {
      return { ok: false, error: 'Unsupported path: ' + path + '. Allowed: ' + ALLOWED_PATHS.join(', ') };
    }
    if (path === 'index.html') return { ok: false, error: 'index.html cannot be deleted.' };
    const existed = workspace.delete(path);
    return { ok: true, path, deleted: existed };
  }
  if (name === 'validate_app') {
    const result = catalog.validateFiles(workspaceFiles(workspace));
    return {
      ok: result.ok,
      passed: result.passed,
      total: result.total,
      failed: result.checks.filter((c) => !c.ok).map((c) => ({
        id: c.id,
        label: c.label.en,
        detail: c.detail || '',
      })),
    };
  }
  return { ok: false, error: 'Unknown tool: ' + name };
}

function throwIfAborted(signal) {
  if (signal && signal.aborted) {
    const err = new Error('Aborted');
    err.name = 'AbortError';
    throw err;
  }
}

function previewArgs(args) {
  if (!args || typeof args !== 'object') return {};
  if (typeof args.path === 'string') return { path: args.path };
  return {};
}

export async function runAgent({
  settings,
  prompt,
  files,
  history,
  lang,
  signal,
  chat = llm.chatCompletion,
  maxRounds = MAX_ROUNDS,
  onEvent,
}) {
  const workspace = createWorkspace(files);
  const messages = buildInitialMessages({ history, files, prompt, lang });
  const emit = (event) => { if (onEvent) onEvent(event); };
  let rounds = 0;
  let toolCalls = 0;
  let finished = false;
  let finalText = '';

  while (rounds < maxRounds) {
    throwIfAborted(signal);
    rounds += 1;
    emit({ type: 'model-start', round: rounds });
    const reply = await chat({ settings, messages, tools: TOOLS, signal });
    throwIfAborted(signal);
    const msg = reply && reply.message ? reply.message : reply;
    if (!msg || typeof msg !== 'object') throw new Error('Model returned an empty response');
    const calls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    const assistantMessage = {
      role: 'assistant',
      content: msg.content == null ? '' : String(msg.content),
    };
    if (calls.length) assistantMessage.tool_calls = calls;
    messages.push(assistantMessage);
    emit({ type: 'model-end', round: rounds, toolCalls: calls.length });

    if (!calls.length) {
      finalText = assistantMessage.content.trim();
      finished = true;
      break;
    }

    for (const call of calls) {
      toolCalls += 1;
      const name = String((call.function && call.function.name) || '');
      const rawArgs = call.function ? call.function.arguments : '';
      const args = parseArgs(rawArgs);
      emit({ type: 'tool-start', round: rounds, id: call.id, name, args: previewArgs(args) });
      const result = executeTool(name, rawArgs, workspace);
      emit({ type: 'tool-end', round: rounds, id: call.id, name, result });
      messages.push({
        role: 'tool',
        tool_call_id: call.id || ('call_' + toolCalls),
        content: JSON.stringify(result),
      });
    }
  }

  if (!finished) throw new Error('Agent did not finish within ' + maxRounds + ' rounds');
  const outFiles = workspaceFiles(workspace);
  if (!outFiles.some((f) => f.path === 'index.html')) {
    throw new Error('Agent finished without an index.html file');
  }
  const fallback = lang === 'zh' ? '已完成应用更新。' : 'Updated the app.';
  const summary = finalText || fallback;
  const nextHistory = (Array.isArray(history) ? history : []).concat([
    { role: 'user', content: String(prompt || '') },
    { role: 'assistant', content: summary },
  ]);
  return {
    summary,
    files: outFiles,
    rounds,
    toolCalls,
    history: nextHistory,
  };
}

function sanitizeServerFiles(rawFiles, previewHtml) {
  const out = [];
  const seen = new Set();
  if (Array.isArray(rawFiles)) {
    for (const f of rawFiles) {
      if (!f || typeof f.path !== 'string' || typeof f.content !== 'string') continue;
      const cleanPath = f.path.replace(/^\.\//, '');
      if (!ALLOWED_PATHS.includes(cleanPath) || seen.has(cleanPath)) continue;
      seen.add(cleanPath);
      out.push({ path: cleanPath, content: f.content });
      if (out.length >= ALLOWED_PATHS.length) break;
    }
  }
  if (!seen.has('index.html')) {
    if (typeof previewHtml === 'string' && previewHtml.trim()) {
      return [{ path: 'index.html', content: previewHtml }];
    }
    throw llm.makeAtomsError('invalid_result', 200, 'missing index.html');
  }
  return ALLOWED_PATHS.filter((p) => seen.has(p)).map((p) => ({
    path: p,
    content: out.find((f) => f.path === p).content,
  }));
}

function normalizeServerValidation(raw, files, previewHtml) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const verdict = raw.verdict === 'pass' || raw.verdict === 'fail' ? raw.verdict : 'unknown';
    const issues = Array.isArray(raw.issues)
      ? raw.issues.filter((i) => i && typeof i === 'object').map((i) => ({
        type: String(i.type || 'issue'),
        message: String(i.message || ''),
        severity: String(i.severity || ''),
      }))
      : [];
    const durationMs = Number(raw.duration_ms || raw.durationMs) || 0;
    const detail = issues.map((i) => i.message).filter(Boolean).join('; ');
    const checks = verdict === 'fail' && issues.length
      ? issues.map((iss, i) => ({
        id: iss.type || ('issue-' + i),
        label: { zh: iss.message || iss.type || '校验问题', en: iss.message || iss.type || 'Validation issue' },
        ok: false,
        detail: iss.message || '',
      }))
      : [{
        id: 'server',
        label: { zh: '服务端校验', en: 'Server validation' },
        ok: verdict !== 'fail',
        detail,
      }];
    return {
      verdict,
      issues,
      duration_ms: durationMs,
      checks,
      ok: checks.every((c) => c.ok),
      passed: checks.filter((c) => c.ok).length,
      total: checks.length,
    };
  }
  const local = catalog.validateFiles(files, { previewHtml });
  return Object.assign({
    verdict: local.ok ? 'pass' : 'fail',
    issues: [],
    duration_ms: 0,
  }, local);
}

export async function runServerAgent({
  settings,
  prompt,
  files,
  history,
  lang,
  onEvent,
  signal,
  runTask = llm.runAtomsTask,
  baseUrl,
}) {
  const emit = (event) => { try { if (onEvent) onEvent(event); } catch (e) {} };
  const startedAt = Date.now();
  const serverBase = baseUrl
    || (settings && settings.server && settings.server.baseUrl)
    || llm.ATOMS_SERVER_BASE;
  const modelName = 'atoms-server';
  let roundsSeen = 0;
  let openRound = 0;
  let roundStartTools = 0;
  let toolsEmitted = 0;

  const applyProgress = (info) => {
    if (!info) return;
    const progress = info.progress && typeof info.progress === 'object' ? info.progress : {};
    const stage = typeof info.stage === 'string' ? info.stage : '';
    let round = Number(progress.round) || 0;
    const totalTools = Number(progress.tool_calls) || 0;
    if (!round && roundsSeen === 0 && /^(agent|build|verify|done)$/.test(stage)) round = 1;
    if (round > roundsSeen) {
      if (openRound) {
        emit({ type: 'model-end', round: openRound, toolCalls: toolsEmitted - roundStartTools, model: modelName });
      }
      roundsSeen = round;
      openRound = round;
      roundStartTools = toolsEmitted;
      emit({ type: 'model-start', round, model: modelName });
    }
    if (round === 0 && roundsSeen === 0 && totalTools > 0) {
      roundsSeen = 1;
      openRound = 1;
      roundStartTools = toolsEmitted;
      emit({ type: 'model-start', round: 1, model: modelName });
    }
    while (toolsEmitted < totalTools) {
      toolsEmitted += 1;
      const id = 'srv-tool-' + toolsEmitted;
      const roundNo = openRound || roundsSeen || 1;
      emit({ type: 'tool-start', round: roundNo, id, name: 'server_tool', args: {} });
      emit({ type: 'tool-end', round: roundNo, id, name: 'server_tool', result: { ok: true, calls: toolsEmitted } });
    }
  };

  const out = await runTask({
    baseUrl: serverBase,
    prompt,
    files: files || [],
    history: history || [],
    lang,
    signal,
    onEvent: (ev) => {
      if (!ev) return;
      if (ev.type === 'progress') applyProgress(ev);
    },
  });
  throwIfAborted(signal);

  const result = out && out.result && typeof out.result === 'object' ? out.result : (out && typeof out === 'object' ? out : null);
  if (!result) throw llm.makeAtomsError('invalid_result', 200, 'missing result');
  const meta = result.meta && typeof result.meta === 'object' ? result.meta : {};
  const finalProgress = out && out.progress && typeof out.progress === 'object' ? out.progress : {};
  applyProgress({
    stage: (out && out.stage) || 'done',
    status: (out && out.status) || 'succeeded',
    progress: {
      round: Math.max(Number(finalProgress.round) || 0, Number(meta.rounds) || 0),
      tool_calls: Math.max(Number(finalProgress.tool_calls) || 0, Number(meta.tool_calls) || 0),
    },
  });
  if (openRound) {
    emit({ type: 'model-end', round: openRound, toolCalls: toolsEmitted - roundStartTools, model: modelName });
    openRound = 0;
  } else if (roundsSeen === 0) {
    emit({ type: 'model-start', round: 1, model: modelName });
    emit({ type: 'model-end', round: 1, toolCalls: toolsEmitted, model: modelName });
    roundsSeen = 1;
  }
  throwIfAborted(signal);

  const previewHtml = typeof result.preview_html === 'string' && result.preview_html.trim()
    ? result.preview_html
    : (typeof result.previewHtml === 'string' && result.previewHtml.trim() ? result.previewHtml : catalog.combineFiles(Array.isArray(result.files) ? result.files : []));
  const outFiles = sanitizeServerFiles(result.files, previewHtml);
  const validation = normalizeServerValidation(result.validation, outFiles, previewHtml);
  const fallback = lang === 'zh' ? '已完成应用更新。' : 'Updated the app.';
  const summary = typeof result.summary === 'string' && result.summary.trim() ? result.summary.trim() : fallback;
  const nextHistory = (Array.isArray(history) ? history : []).concat([
    { role: 'user', content: String(prompt || '') },
    { role: 'assistant', content: summary },
  ]);
  const rounds = roundsSeen || Number(meta.rounds) || Number(finalProgress.round) || 1;
  const toolCalls = Math.max(toolsEmitted, Number(meta.tool_calls) || 0, Number(finalProgress.tool_calls) || 0);
  const durationMs = Number(meta.duration_ms) || Number(meta.durationMs) || (Date.now() - startedAt);
  return {
    summary,
    files: outFiles,
    previewHtml: previewHtml || catalog.combineFiles(outFiles),
    validation,
    history: nextHistory,
    rounds,
    toolCalls,
    durationMs,
    meta,
    taskId: out && out.taskId ? out.taskId : '',
    runtimeId: (result.runtime_id || result.runtimeId) || '',
    runtimeUrl: (result.runtime_url || result.runtimeUrl) || '',
  };
}
