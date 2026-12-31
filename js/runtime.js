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

export function withRuntimeVersion(runtimeUrl, version) {
  const raw = String(runtimeUrl || '');
  if (!raw) return '';
  const v = String(version || '').trim();
  if (!v) return raw;
  if (/[?&]v=/.test(raw)) return raw;
  return raw + (raw.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(v);
}

export function projectRuntimeId(projectId) {
  const raw = String(projectId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 56);
  return 'proj_' + (raw || 'default');
}

export function hashScope(text) {
  const s = String(text || '');
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

const NS_MARK = '__atoms_ns_v1__';

function namespaceShim(prefix) {
  const p = JSON.stringify(String(prefix || '') + ':').replace(/</g, '\\u003c');
  return `<script>/*${NS_MARK}*/(function(){
  var PREFIX = ${p};
  var real = null;
  try { real = window.localStorage; } catch (e) { real = null; }
  var mem = {};
  function keys() {
    var out = [];
    if (real) {
      try {
        for (var i = 0; i < real.length; i++) {
          var k = real.key(i);
          if (typeof k === 'string' && k.indexOf(PREFIX) === 0) out.push(k.slice(PREFIX.length));
        }
        return out;
      } catch (e) {}
    }
    var all = Object.keys(mem);
    for (var j = 0; j < all.length; j++) {
      if (all[j].indexOf(PREFIX) === 0) out.push(all[j].slice(PREFIX.length));
    }
    return out;
  }
  function read(k) {
    var sk = String(k);
    var key = PREFIX + sk;
    if (real) {
      try {
        var scoped = real.getItem(key);
        if (scoped !== null) return scoped;
        var legacy = real.getItem(sk);
        if (legacy !== null) return legacy;
      } catch (e) {}
    }
    if (Object.prototype.hasOwnProperty.call(mem, key)) return mem[key];
    return Object.prototype.hasOwnProperty.call(mem, sk) ? mem[sk] : null;
  }
  function write(k, v) {
    var sk = String(k);
    var key = PREFIX + sk;
    var val = String(v);
    mem[key] = val;
    if (real) {
      try {
        real.setItem(key, val);
        if (real.getItem(sk) !== null) real.removeItem(sk);
      } catch (e) {}
    }
  }
  function remove(k) {
    var key = PREFIX + String(k);
    delete mem[key];
    if (real) { try { real.removeItem(key); } catch (e) {} }
  }
  var api = {
    getItem: function (k) { return read(k); },
    setItem: function (k, v) { write(k, v); },
    removeItem: function (k) { remove(k); },
    clear: function () {
      var ks = keys();
      for (var i = 0; i < ks.length; i++) remove(ks[i]);
      mem = {};
    },
    key: function (i) {
      var ks = keys();
      return i >= 0 && i < ks.length ? ks[i] : null;
    },
    get length() { return keys().length; }
  };
  try { Object.defineProperty(window, 'localStorage', { configurable: true, value: api }); } catch (e) {}
})();</script>`;
}

export function namespacedPreviewHtml(html, scope) {
  const src = typeof html === 'string' ? html : '';
  if (!src || !scope) return src;
  if (src.indexOf(NS_MARK) >= 0) return src;
  const shim = namespaceShim(scope);
  const i = src.toLowerCase().indexOf('<head');
  if (i >= 0) {
    const j = src.indexOf('>', i);
    if (j >= 0) return src.slice(0, j + 1) + '\n' + shim + '\n' + src.slice(j + 1);
  }
  return shim + '\n' + src;
}
