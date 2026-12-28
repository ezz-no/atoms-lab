export function messageSignature(m, uiLang) {
  if (!m) return '';
  if (m.role === 'user') return 'u|' + JSON.stringify([uiLang, m.content]);
  const meta = m.meta || {};
  return 'a|' + JSON.stringify([
    uiLang,
    m.content,
    meta.idx || 0,
    meta.model || '',
    meta.error ? 1 : 0,
    Array.isArray(meta.steps) ? meta.steps.map((s) => [s.label, s.detail || '', s.status]) : [],
  ]);
}

export function runHeaderSignature(run, uiLang) {
  return run ? 'r|' + JSON.stringify([uiLang, run.projectId]) : '';
}

export function stepSignature(step) {
  return step ? JSON.stringify([step.label, step.detail || '', step.status || 'pending']) : '';
}

export function stepPatch(step) {
  const status = (step && step.status) || 'pending';
  const icon = status === 'done' ? '✓' : status === 'error' ? '!' : status === 'running' ? '◌' : '·';
  return {
    className: 'trace-step ' + status,
    icon,
    label: (step && step.label) || '',
    detail: (step && step.detail) || '',
  };
}

export function diffList(prev = [], next = []) {
  const ops = [];
  const common = Math.min(prev.length, next.length);
  for (let i = 0; i < common; i += 1) {
    if (prev[i] !== next[i]) ops.push({ type: 'replace', index: i });
  }
  if (next.length > common) ops.push({ type: 'append', from: common, to: next.length });
  if (prev.length > common) ops.push({ type: 'truncate', from: common });
  return ops;
}
