export const SANDBOX_RUNTIME = 'allow-scripts allow-forms allow-modals allow-popups';
export const SANDBOX_FALLBACK = 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups';

export function absoluteRuntimeUrl(raw, serverBase) {
  if (!raw || typeof raw !== 'string') return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (!serverBase) return '';
  try {
    return new URL(raw, serverBase).toString();
  } catch (e) {
    return '';
  }
}

export function versionRuntimeUrl(version, serverBase) {
  if (!version) return '';
  if (version.runtimeUrl) return absoluteRuntimeUrl(version.runtimeUrl, serverBase);
  const id = version.runtimeId || (version.meta && (version.meta.runtime_id || version.meta.runtimeId));
  if (id && serverBase) return serverBase.replace(/\/+$/, '') + '/runtime/' + encodeURIComponent(id) + '/';
  return '';
}

export function isIsolatedSandbox(sandboxAttr) {
  return typeof sandboxAttr === 'string' && !/(?:^|\s)allow-same-origin(?:\s|$)/.test(sandboxAttr);
}
