import { contrastInk } from './util.js';

export const STYLE_IDS = ['minimal', 'editorial', 'playful', 'glass', 'cyber', 'dark'];

export const STYLE_LABELS = {
  minimal: { zh: '极简', en: 'Minimal' },
  editorial: { zh: '杂志', en: 'Editorial' },
  playful: { zh: '活泼', en: 'Playful' },
  glass: { zh: '玻璃拟态', en: 'Glass' },
  cyber: { zh: '赛博', en: 'Cyber' },
  dark: { zh: '暗色', en: 'Dark' },
};

export const COLOR_WORDS = [
  ['紫', 'purple', '#7c5cff'],
  ['蓝', 'blue', '#2563eb'],
  ['绿', 'green', 'emerald', '#16a34a'],
  ['橙', 'orange', '#ea580c'],
  ['红', 'red', '#dc2626'],
  ['粉', 'pink', 'rose', '#db2777'],
  ['青', 'teal', 'cyan', '#0891b2'],
  ['黄', 'amber', 'yellow', 'gold', '#d97706'],
  ['棕', 'brown', '#92400e'],
  ['黑', 'black', '#27272a'],
];

export function themeCss(spec) {
  const accent = spec.color || '#e2542c';
  const ink = contrastInk(accent);
  const style = STYLE_IDS.includes(spec.style) ? spec.style : 'minimal';
  const darkDefault = !!spec.preferDark || ['glass', 'cyber', 'dark'].includes(style);

  const P = {
    minimal: {
      light: ['#faf9f6', '#ffffff', '#171614', '#5b574f', '#918b80', 'rgba(23,22,20,.12)', '#ffffff', '14px', '9px'],
      dark:  ['#111214', '#17191c', '#f2f2ef', '#b1b3b8', '#7f848c', 'rgba(255,255,255,.12)', '#1e2126', '14px', '9px'],
    },
    editorial: {
      light: ['#f5efe1', '#fffdf7', '#1e1a14', '#5f5647', '#948a78', 'rgba(30,26,20,.18)', 'none', '5px', '3px'],
      dark:  ['#191613', '#221e19', '#f3ead9', '#c0b4a0', '#8f8371', 'rgba(243,234,217,.18)', 'none', '5px', '3px'],
    },
    playful: {
      light: ['color-mix(in srgb, ' + accent + ' 8%, #fffdf8)', '#ffffff', '#1f1a2e', '#5d5573', '#8e86a3', 'rgba(31,26,46,.14)', '0 10px 26px -18px rgba(31,26,46,.35)', '22px', '14px'],
      dark:  ['#17141f', '#221d2e', '#f6f1ff', '#bdb2d6', '#8f86a6', 'rgba(246,241,255,.14)', '0 10px 30px -18px rgba(0,0,0,.6)', '22px', '14px'],
    },
    glass: {
      light: ['linear-gradient(150deg,#e8edf7 0%,#f6f1ea 55%,#e9f2f0 100%)', 'rgba(255,255,255,.62)', '#111827', '#4b5565', '#7d8798', 'rgba(255,255,255,.7)', '0 18px 48px -28px rgba(17,24,39,.35)', '20px', '12px'],
      dark:  ['linear-gradient(150deg,#090d18 0%,#0d1426 55%,#0a1220 100%)', 'rgba(255,255,255,.07)', '#eef2fb', '#a9b3c7', '#808aa0', 'rgba(255,255,255,.14)', '0 18px 50px -20px rgba(0,0,0,.7)', '20px', '12px'],
    },
    cyber: {
      light: ['#f2f6f8', '#ffffff', '#081014', '#41525f', '#7b8b98', 'rgba(8,16,20,.18)', 'none', '7px', '4px'],
      dark:  ['#050609', '#0b0e14', '#e6f1ff', '#93a4b8', '#5e6d80', 'rgba(120,200,255,.16)', '0 0 0 1px rgba(120,200,255,.05), 0 18px 44px -26px rgba(0,0,0,.9)', '7px', '4px'],
    },
    dark: {
      light: ['#f4f4f2', '#ffffff', '#131417', '#51545c', '#8b8f98', 'rgba(19,20,23,.12)', '0 8px 24px -18px rgba(19,20,23,.3)', '14px', '9px'],
      dark:  ['#0d0e11', '#15171b', '#f1f2f5', '#a9adb7', '#787e8a', 'rgba(255,255,255,.11)', '0 12px 32px -22px rgba(0,0,0,.8)', '14px', '9px'],
    },
  };
  const L = P[style].light;
  const D = P[style].dark;
  const headFont = {
    editorial: '"Iowan Old Style","Palatino Linotype","Songti SC","Noto Serif SC",Georgia,serif',
    playful: 'ui-rounded,"SF Pro Rounded","Hiragino Maru Gothic ProN","PingFang SC",system-ui,sans-serif',
    cyber: 'ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace',
    minimal: '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',
    glass: '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',
    dark: '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',
  }[style];
  const bodyFont = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  const monoFont = 'ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace';
  const block = (v) => `--bg:${v[0]};--card:${v[1]};--ink:${v[2]};--ink-2:${v[3]};--ink-3:${v[4]};--line:${v[5]};--shadow:${v[6]};--radius:${v[7]};--radius-sm:${v[8]};`;

  return `
:root{
  color-scheme:${darkDefault ? 'dark' : 'light'};
  --accent:${accent};
  --accent-ink:${ink};
  --accent-soft:color-mix(in srgb,var(--accent) 14%,transparent);
  --accent-tint:color-mix(in srgb,var(--accent) 8%,transparent);
  --font-head:${headFont};
  --font-body:${bodyFont};
  --font-mono:${monoFont};
  ${block(L)}
}
[data-theme="dark"]{
  color-scheme:dark;
  ${block(D)}
  --accent-soft:color-mix(in srgb,var(--accent) 20%,transparent);
  --accent-tint:color-mix(in srgb,var(--accent) 10%,transparent);
}
`;
}

export function defaultThemeFor(spec) {
  const style = STYLE_IDS.includes(spec.style) ? spec.style : 'minimal';
  return (spec.preferDark || ['glass', 'cyber', 'dark'].includes(style)) ? 'dark' : 'light';
}

export function baseAppCss() {
  return `
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:var(--bg);color:var(--ink);font-family:var(--font-body);font-size:15px;line-height:1.55;min-height:100vh;-webkit-font-smoothing:antialiased;overflow-x:hidden}
[hidden]{display:none !important}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer}
h1,h2,h3,h4{margin:0;font-family:var(--font-head);line-height:1.2;letter-spacing:-.015em;font-weight:650}
p{margin:0}
a{color:inherit}
::selection{background:color-mix(in srgb,var(--accent) 28%,transparent)}
.app-shell{max-width:1040px;margin:0 auto;padding:26px 22px 64px}
.topbar{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:26px}
.brand{display:flex;align-items:center;gap:12px;min-width:0}
.brand-mark{width:38px;height:38px;flex:0 0 auto;border-radius:12px;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-weight:700;font-size:17px;font-family:var(--font-head);box-shadow:var(--shadow)}
.brand h1{font-size:24px}
.brand p{margin-top:3px;color:var(--ink-2);font-size:13.5px}
.icon-btn{width:36px;height:36px;flex:0 0 auto;border-radius:999px;border:1px solid var(--line);background:var(--card);display:grid;place-items:center;color:var(--ink-2);transition:.15s;font-size:15px;line-height:1}
.icon-btn:hover{color:var(--ink);border-color:color-mix(in srgb,var(--ink) 32%,transparent);transform:translateY(-1px)}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}
.soft-card{background:color-mix(in srgb,var(--card) 60%,transparent);border:1px solid var(--line);border-radius:var(--radius)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:9px 14px;border-radius:var(--radius-sm);font-weight:600;font-size:13.5px;transition:.15s;white-space:nowrap}
.btn:hover{border-color:color-mix(in srgb,var(--ink) 32%,transparent);transform:translateY(-1px)}
.btn:active{transform:translateY(0)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.btn.primary:hover{filter:brightness(1.06)}
.btn.ghost{border-color:transparent;background:transparent;color:var(--ink-2)}
.btn.ghost:hover{background:var(--accent-tint);color:var(--ink)}
.btn.danger{color:#d33f3f;border-color:color-mix(in srgb,#d33f3f 30%,transparent);background:transparent}
.btn.sm{padding:6px 10px;font-size:12.5px;border-radius:calc(var(--radius-sm) - 2px)}
.btn.icon{width:34px;height:34px;padding:0;border-radius:999px}
.input,select.input,textarea.input{width:100%;background:var(--card);border:1px solid var(--line);border-radius:var(--radius-sm);padding:10px 12px;outline:none;transition:.15s}
.input::placeholder{color:var(--ink-3)}
.input:focus,select.input:focus,textarea.input:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
textarea.input{resize:vertical;min-height:84px;line-height:1.55}
label.field{display:flex;flex-direction:column;gap:5px;font-size:12px;color:var(--ink-2);font-weight:600}
.chip{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:600;line-height:1.5;border:1px solid var(--line);background:color-mix(in srgb,var(--card) 75%,transparent);color:var(--ink-2);white-space:nowrap}
.chip.accent{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 32%,transparent);color:var(--accent)}
.chip.ink{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.chip.warn{background:color-mix(in srgb,#d97706 14%,transparent);border-color:color-mix(in srgb,#d97706 35%,transparent);color:#b45309}
.chip.bad{background:color-mix(in srgb,#dc2626 12%,transparent);border-color:color-mix(in srgb,#dc2626 30%,transparent);color:#dc2626}
.chip.ok{background:color-mix(in srgb,#16a34a 12%,transparent);border-color:color-mix(in srgb,#16a34a 30%,transparent);color:#15803d}
.empty{text-align:center;padding:34px 18px;color:var(--ink-3);font-size:13.5px}
.empty strong{display:block;color:var(--ink-2);font-size:14px;margin-bottom:4px;font-weight:600}
.stack{display:flex;flex-direction:column;gap:12px}
.row{display:flex;align-items:center;gap:10px}
.grow{flex:1;min-width:0}
.muted{color:var(--ink-3);font-size:12px}
.divider{height:1px;background:var(--line);border:0;margin:16px 0}
.pill-tabs{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:color-mix(in srgb,var(--ink) 6%,transparent);border:1px solid var(--line)}
.pill-tabs button{border:0;background:transparent;color:var(--ink-2);padding:6px 12px;border-radius:999px;font-size:12.5px;font-weight:600}
.pill-tabs button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.08)}
.toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(20px);background:var(--ink);color:var(--bg);padding:9px 16px;border-radius:999px;font-size:13px;opacity:0;pointer-events:none;transition:.25s;z-index:60;box-shadow:var(--shadow)}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
.fade-in{animation:fadeIn .28s ease both}
@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (max-width:640px){
  .app-shell{padding:18px 14px 52px}
  .brand h1{font-size:21px}
  .topbar{margin-bottom:20px}
}
`;
}

export function styleExtras(style) {
  if (style === 'glass') {
    return `
body{background-attachment:fixed}
.card,.soft-card,.browser-card{backdrop-filter:blur(16px) saturate(140%);-webkit-backdrop-filter:blur(16px) saturate(140%)}
`;
  }
  if (style === 'cyber') {
    return `
body{background-image:linear-gradient(rgba(120,200,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(120,200,255,.05) 1px,transparent 1px);background-size:28px 28px}
.btn.primary{box-shadow:0 0 22px -6px var(--accent)}
.card{box-shadow:var(--shadow)}
`;
  }
  if (style === 'editorial') {
    return `
.brand h1{font-weight:600}
.card{border-width:1px}
`;
  }
  if (style === 'playful') {
    return `
.card{border-width:1.5px}
.btn{border-width:1.5px}
`;
  }
  return '';
}

export function generatedCss(spec, kindCss) {
  return themeCss(spec) + baseAppCss() + styleExtras(spec.style) + '\n' + kindCss;
}
