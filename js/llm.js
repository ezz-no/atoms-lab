const SYSTEM_PROMPT = `You are Atoms Lab, an expert product engineer and UI designer.
You build complete, polished, production-quality web apps as plain static files (no build step, no frameworks, no external CDNs, no network requests).

Rules:
- Return ONLY a single valid JSON object, with no markdown fences and no commentary.
- JSON shape: {"name": string, "summary": string, "plan": string[], "files": [{"path": "index.html"|"styles.css"|"app.js", "content": string}]}
- Always include index.html; it must link styles.css and app.js using relative paths (<link rel="stylesheet" href="styles.css"> and <script src="app.js"></script>). You may also inline code inside index.html instead, but then omit the extra files.
- Use vanilla HTML, CSS and JavaScript only. No external fonts, images, scripts or APIs. No ES module imports.
- Make it genuinely interactive with real state and data persistence using localStorage (wrap storage calls in try/catch).
- Responsive design for desktop and mobile, with light and dark theme support via a [data-theme="dark"] selector and a toggle button.
- High visual craft: clear typography scale, generous spacing, strong hierarchy, thoughtful details, accessible contrast and focus states.
- All user-facing copy must be in the requested language.
- If existing files are provided, apply the requested change and return the FULL updated contents of every file (do not return diffs).
- Keep the JSON strings properly escaped. Never put unescaped double quotes or raw newlines inside JSON string values.`;

const TARGET_LANG = {
  zh: 'Chinese (Simplified)',
  en: 'English',
};

function extractJson(text) {
  const t = String(text || '').trim();
  try { return JSON.parse(t); } catch (e) {}
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try { return JSON.parse(fenced[1].trim()); } catch (e) {}
  }
  const first = t.indexOf('{');
  const last = t.lastIndexOf('}');
  if (first !== -1 && last > first) {
    try { return JSON.parse(t.slice(first, last + 1)); } catch (e) {}
  }
  throw new Error('Model reply was not valid JSON');
}

function sanitizeFiles(rawFiles) {
  const allowed = ['index.html', 'styles.css', 'app.js'];
  const out = [];
  if (!Array.isArray(rawFiles)) return out;
  for (const f of rawFiles) {
    if (!f || typeof f.path !== 'string' || typeof f.content !== 'string') continue;
    const path = f.path.replace(/^\.?\//, '').trim();
    if (allowed.indexOf(path) === -1) continue;
    out.push({ path, content: f.content });
  }
  return out;
}

export function llmConfigured(settings) {
  const llm = settings && settings.llm;
  return !!(llm && llm.apiKey && llm.baseUrl && llm.model);
}

export function buildUserPrompt({ prompt, prevFiles, prevSummary, spec, lang }) {
  const lines = [];
  lines.push('User request: ' + prompt);
  lines.push('Requested UI language: ' + (TARGET_LANG[lang] || TARGET_LANG.en));
  if (spec) {
    lines.push('Detected app kind: ' + spec.kind + '; style hint: ' + (spec.style || 'minimal') + '; accent: ' + (spec.color || ''));
  }
  if (prevFiles && prevFiles.length) {
    lines.push('');
    lines.push('Current app files (update them according to the request):');
    for (const f of prevFiles) {
      lines.push('--- FILE: ' + f.path + ' ---');
      lines.push(f.content);
    }
    if (prevSummary) lines.push('Previous summary: ' + prevSummary);
  } else {
    lines.push('');
    lines.push('Create a brand new app from scratch for this request.');
  }
  return lines.join('\n');
}

export async function callLLM({ settings, prompt, prevFiles, prevSummary, spec, lang, signal, onRequest }) {
  const llm = settings.llm;
  const base = String(llm.baseUrl || '').replace(/\/+$/, '');
  const url = base + '/chat/completions';
  const body = {
    model: llm.model,
    temperature: 0.5,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserPrompt({ prompt, prevFiles, prevSummary, spec, lang }) },
    ],
  };
  if (onRequest) onRequest({ url, model: llm.model });
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + llm.apiKey,
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    throw new Error('Network error or CORS blocked while calling the model endpoint. Check the base URL and that your provider allows browser requests.');
  }
  const text = await res.text();
  if (!res.ok) {
    let msg = text.slice(0, 300);
    try {
      const j = JSON.parse(text);
      msg = (j.error && (j.error.message || j.error)) || msg;
    } catch (e) {}
    throw new Error('Model API error (' + res.status + '): ' + msg);
  }
  let payload;
  try { payload = JSON.parse(text); } catch (e) { throw new Error('Model API returned invalid JSON'); }
  const content = payload && payload.choices && payload.choices[0] && payload.choices[0].message && payload.choices[0].message.content;
  if (!content) throw new Error('Model returned an empty response');
  const data = extractJson(content);
  const files = sanitizeFiles(data.files);
  if (!files.some((f) => f.path === 'index.html')) {
    throw new Error('Model response did not include an index.html file');
  }
  return {
    name: typeof data.name === 'string' ? data.name : '',
    summary: typeof data.summary === 'string' ? data.summary : '',
    plan: Array.isArray(data.plan) ? data.plan.map(String).slice(0, 8) : [],
    files,
  };
}
