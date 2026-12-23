import { shell, preludeJs, tx, appFootCss } from './common.js';

export const meta = {
  id: 'notes',
  mark: '✎',
  title: { zh: '灵感笔记', en: 'Notebook' },
  tagline: { zh: '安静地记录每一个想法', en: 'A quiet place for your ideas' },
  color: '#0f766e',
  defaults: { search: true, tags: true, stats: true, seed: true },
};

export function build(spec, ctx) {
  const lang = ctx.lang;
  const f = spec.features || {};
  const T = (z, e) => tx(lang, z, e);

  const strings = {
    newNote: T('新建笔记', 'New note'),
    searchPh: T('搜索笔记…', 'Search notes…'),
    allTags: T('全部', 'All'),
    untitled: T('无标题笔记', 'Untitled note'),
    titlePh: T('标题', 'Title'),
    tagPh: T('标签', 'Tag'),
    bodyPh: T('开始写点什么…', 'Start writing…'),
    preview: T('预览', 'Preview'),
    edit: T('编辑', 'Edit'),
    del: T('删除', 'Delete'),
    delConfirm: T('确定删除这篇笔记吗？', 'Delete this note?'),
    emptyTitle: T('选择一篇笔记', 'Select a note'),
    emptySub: T('或从左侧新建一篇', 'or create a new one on the left'),
    noNotesTitle: T('还没有笔记', 'No notes yet'),
    noNotesSub: T('点击“新建笔记”开始记录', 'Click “New note” to begin'),
    words: T('字', 'words'),
    savedAt: T('更新于', 'Updated'),
    seed1Title: T('欢迎来到笔记', 'Welcome to your notebook'),
    seed1Tag: T('入门', 'Start'),
    seed1Body: T('# 欢迎\n\n这是一个**本地优先**的笔记应用。\n\n- 点击左侧任意笔记开始编辑\n- 支持 `# 标题`、**加粗**、列表与引用\n- 所有内容自动保存在浏览器里\n\n> 你的想法，值得被记下来。', '# Welcome\n\nThis is a **local-first** notebook.\n\n- Pick any note on the left to edit\n- Supports `# headings`, **bold**, lists and quotes\n- Everything saves automatically in this browser\n\n> Good ideas deserve a quiet place.'),
    seed2Title: T('产品灵感', 'Product ideas'),
    seed2Tag: T('想法', 'Ideas'),
    seed2Body: T('## 下次迭代\n\n1. 支持标签筛选\n2. 增加 Markdown 预览\n3. 保持界面安静\n\n*少即是多。*', '## Next iteration\n\n1. Tag filtering\n2. Markdown preview\n3. Keep the interface quiet\n\n*Less, but better.*'),
    seed3Title: T('读书摘记', 'Reading notes'),
    seed3Tag: T('阅读', 'Reading'),
    seed3Body: T('## 摘录\n\n> 做出好产品的秘诀，是持续把复杂留给自己，把简单留给用户。\n\n—— 随手记', '## Excerpt\n\n> The craft of a good product is keeping the complexity for yourself and leaving simplicity to the user.\n\n— quick note'),
  };

  const body = `
<section class="notes-grid">
  <aside class="card notes-side">
    <div class="side-top">
      <button id="new-note" class="btn primary sm" type="button">+ ${strings.newNote}</button>
      ${f.search ? `<input id="note-search" class="input search-input" placeholder="${strings.searchPh}" aria-label="${strings.searchPh}">` : ''}
    </div>
    ${f.tags ? '<div id="tag-filter" class="tag-filter"></div>' : ''}
    <ul id="note-list" class="note-list"></ul>
    <div id="list-empty" class="empty" hidden>
      <strong>${strings.noNotesTitle}</strong><span>${strings.noNotesSub}</span>
    </div>
  </aside>
  <section class="card editor">
    <div id="editor-empty" class="empty">
      <strong>${strings.emptyTitle}</strong><span>${strings.emptySub}</span>
    </div>
    <div id="editor-body" hidden>
      <div class="editor-head">
        <input id="note-title" class="input title-input" placeholder="${strings.titlePh}" maxlength="80" aria-label="${strings.titlePh}">
        ${f.tags ? `<input id="note-tag" class="input tag-input" placeholder="${strings.tagPh}" maxlength="18" aria-label="${strings.tagPh}">` : ''}
        <button id="toggle-preview" class="btn sm" type="button">${strings.preview}</button>
        <button id="delete-note" class="btn danger sm" type="button">${strings.del}</button>
      </div>
      <textarea id="note-body" class="input body-input" placeholder="${strings.bodyPh}" aria-label="${strings.bodyPh}"></textarea>
      <div id="note-preview" class="note-preview" hidden></div>
      <div class="editor-foot">
        <span id="note-meta"></span>
        <span id="note-count"></span>
      </div>
    </div>
  </section>
</section>
`;

  const css = `
.notes-grid{display:grid;grid-template-columns:286px 1fr;gap:14px;align-items:stretch;min-height:520px}
.notes-side{display:flex;flex-direction:column;overflow:hidden;max-height:calc(100vh - 170px)}
.side-top{display:flex;flex-direction:column;gap:8px;padding:12px}
.side-top .btn{width:100%}
.search-input{height:36px;padding:6px 12px;border-radius:999px}
.tag-filter{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 10px}
.tag-filter button{border:1px solid var(--line);background:transparent;color:var(--ink-2);border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:600}
.tag-filter button.on{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 35%,transparent);color:var(--accent)}
.note-list{list-style:none;margin:0;padding:6px;overflow-y:auto;flex:1}
.note-item{padding:10px 11px;border-radius:calc(var(--radius-sm) + 2px);cursor:pointer;border:1px solid transparent;transition:.12s;margin-bottom:3px}
.note-item:hover{background:color-mix(in srgb,var(--ink) 4%,transparent)}
.note-item.on{background:var(--accent-tint);border-color:color-mix(in srgb,var(--accent) 24%,transparent)}
.note-item .ni-title{font-size:13.5px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.note-item .ni-snippet{font-size:12px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.note-item .ni-meta{display:flex;align-items:center;gap:6px;margin-top:6px}
.note-item .ni-time{font-size:11px;color:var(--ink-3)}
.editor{display:flex;flex-direction:column;overflow:hidden;max-height:calc(100vh - 170px)}
.editor-head{display:flex;gap:8px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.title-input{flex:1 1 180px;border-color:transparent;background:transparent;font-family:var(--font-head);font-size:18px;font-weight:650;padding:6px 8px}
.title-input:focus{border-color:var(--accent);background:var(--card)}
.editor-head .tag-input{flex:0 0 110px;padding:7px 10px;font-size:12.5px}
.body-input{flex:1;min-height:280px;border:0;border-radius:0;background:transparent;padding:16px 18px;resize:none;font-size:14px;line-height:1.7;font-family:var(--font-body)}
.body-input:focus{box-shadow:none;border-color:transparent}
.note-preview{flex:1;min-height:280px;padding:16px 20px;overflow-y:auto;font-size:14px;line-height:1.75}
.note-preview h1{font-size:24px;margin:4px 0 10px}
.note-preview h2{font-size:19px;margin:16px 0 8px}
.note-preview h3{font-size:16px;margin:14px 0 6px}
.note-preview p{margin:0 0 10px}
.note-preview ul,.note-preview ol{margin:0 0 10px;padding-left:22px}
.note-preview li{margin:3px 0}
.note-preview blockquote{margin:10px 0;padding:8px 14px;border-left:3px solid var(--accent);background:var(--accent-tint);border-radius:0 var(--radius-sm) var(--radius-sm) 0;color:var(--ink-2)}
.note-preview code{font-family:var(--font-mono);font-size:12.5px;background:color-mix(in srgb,var(--ink) 7%,transparent);padding:1px 5px;border-radius:5px}
.note-preview hr{border:0;border-top:1px solid var(--line);margin:16px 0}
.editor-foot{display:flex;justify-content:space-between;gap:10px;padding:9px 16px;border-top:1px solid var(--line);font-size:12px;color:var(--ink-3)}
@media (max-width:760px){
  .notes-grid{grid-template-columns:1fr}
  .notes-side{max-height:210px}
  .editor{max-height:none}
  .body-input{min-height:240px}
}
`;

  const js = `
${preludeJs(spec, Object.assign({}, ctx, { strings }), `const HAS_SEARCH = ${!!f.search};
const HAS_TAGS = ${!!f.tags};
const SEED = ${!!f.seed};
`)}

function makeSeed(){
  const now = Date.now();
  return { notes: [
    { id: uid(), title: STR.seed1Title, body: STR.seed1Body, tag: STR.seed1Tag, updatedAt: now - 3600000 },
    { id: uid(), title: STR.seed2Title, body: STR.seed2Body, tag: STR.seed2Tag, updatedAt: now - 7200000 },
    { id: uid(), title: STR.seed3Title, body: STR.seed3Body, tag: STR.seed3Tag, updatedAt: now - 86400000 }
  ], activeId: null };
}
let data = loadData();
function ensureData(){
  if(!data || !Array.isArray(data.notes)) data = SEED ? makeSeed() : { notes: [], activeId: null };
  if(!data.notes.find(function(n){ return n.id === data.activeId; })){
    data.activeId = data.notes.length ? data.notes[0].id : null;
  }
}
ensureData();
let query = '';
let tagFilter = '';
let previewMode = false;
let saveTimer = null;

function activeNote(){
  return data.notes.find(function(n){ return n.id === data.activeId; }) || null;
}
function relTime(ts){
  const diff = Math.max(0, Date.now() - ts);
  const m = Math.floor(diff / 60000);
  if(m < 1) return LANG === 'zh' ? '刚刚' : 'just now';
  if(m < 60) return LANG === 'zh' ? m + ' 分钟前' : m + 'm ago';
  const h = Math.floor(m / 60);
  if(h < 24) return LANG === 'zh' ? h + ' 小时前' : h + 'h ago';
  return shortDate(isoDate(new Date(ts)));
}
function snippet(body){
  const line = String(body || '').split('\\n').find(function(l){ return l.trim().length; }) || '';
  return line.replace(/[#>*\`\\-]/g, '').trim();
}
function renderTags(){
  if(!HAS_TAGS) return;
  const el = $('#tag-filter');
  if(!el) return;
  const tags = [];
  data.notes.forEach(function(n){ if(n.tag && tags.indexOf(n.tag) === -1) tags.push(n.tag); });
  if(!tags.length){ el.innerHTML = ''; return; }
  let html = '<button type="button" data-tag="" class="' + (tagFilter === '' ? 'on' : '') + '">' + esc(STR.allTags) + '</button>';
  tags.forEach(function(t){
    html += '<button type="button" data-tag="' + esc(t) + '" class="' + (tagFilter === t ? 'on' : '') + '"># ' + esc(t) + '</button>';
  });
  el.innerHTML = html;
}
function filteredNotes(){
  const q = query.trim().toLowerCase();
  return data.notes.filter(function(n){
    if(tagFilter && n.tag !== tagFilter) return false;
    if(q && (n.title + ' ' + n.body).toLowerCase().indexOf(q) === -1) return false;
    return true;
  }).sort(function(a, b){ return (b.updatedAt || 0) - (a.updatedAt || 0); });
}
function renderList(){
  const list = $('#note-list');
  const items = filteredNotes();
  const empty = $('#list-empty');
  if(!items.length){
    list.innerHTML = '';
    empty.hidden = data.notes.length > 0 ? false : true;
    if(!data.notes.length) empty.hidden = false;
    return;
  }
  empty.hidden = true;
  list.innerHTML = items.map(function(n){
    return '<li class="note-item' + (n.id === data.activeId ? ' on' : '') + '" data-id="' + n.id + '">' +
      '<div class="ni-title">' + esc(n.title || STR.untitled) + '</div>' +
      '<div class="ni-snippet">' + esc(snippet(n.body) || STR.bodyPh) + '</div>' +
      '<div class="ni-meta">' + (HAS_TAGS && n.tag ? '<span class="chip accent"># ' + esc(n.tag) + '</span>' : '') +
      '<span class="ni-time">' + esc(relTime(n.updatedAt || Date.now())) + '</span></div>' +
    '</li>';
  }).join('');
}
function mdToHtml(src){
  const lines = String(src || '').split('\\n');
  let html = '';
  let inUl = false, inOl = false, inCode = false;
  function inline(s){
    return esc(s)
      .replace(/\`([^\`]+)\`/g, '<code>$1</code>')
      .replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>')
      .replace(/\\*([^*]+)\\*/g, '<em>$1</em>');
  }
  function closeLists(){
    if(inUl){ html += '</ul>'; inUl = false; }
    if(inOl){ html += '</ol>'; inOl = false; }
  }
  lines.forEach(function(line){
    if(line.trim().indexOf('\`\`\`') === 0){
      closeLists();
      if(!inCode){ html += '<pre><code>'; inCode = true; }
      else { html += '</code></pre>'; inCode = false; }
      return;
    }
    if(inCode){ html += esc(line) + '\\n'; return; }
    const t = line.trim();
    if(!t){ closeLists(); return; }
    if(/^###\\s+/.test(t)){ closeLists(); html += '<h3>' + inline(t.replace(/^###\\s+/, '')) + '</h3>'; return; }
    if(/^##\\s+/.test(t)){ closeLists(); html += '<h2>' + inline(t.replace(/^##\\s+/, '')) + '</h2>'; return; }
    if(/^#\\s+/.test(t)){ closeLists(); html += '<h1>' + inline(t.replace(/^#\\s+/, '')) + '</h1>'; return; }
    if(/^>\\s?/.test(t)){ closeLists(); html += '<blockquote>' + inline(t.replace(/^>\\s?/, '')) + '</blockquote>'; return; }
    if(/^(-|\\*)\\s+/.test(t)){
      if(inOl){ html += '</ol>'; inOl = false; }
      if(!inUl){ html += '<ul>'; inUl = true; }
      html += '<li>' + inline(t.replace(/^(-|\\*)\\s+/, '')) + '</li>';
      return;
    }
    if(/^\\d+[.)]\\s+/.test(t)){
      if(inUl){ html += '</ul>'; inUl = false; }
      if(!inOl){ html += '<ol>'; inOl = true; }
      html += '<li>' + inline(t.replace(/^\\d+[.)]\\s+/, '')) + '</li>';
      return;
    }
    if(/^(---|\\*\\*\\*)$/.test(t)){ closeLists(); html += '<hr>'; return; }
    closeLists();
    html += '<p>' + inline(t) + '</p>';
  });
  closeLists();
  if(inCode) html += '</code></pre>';
  return html;
}
function wordCount(text){
  const t = String(text || '').trim();
  if(!t) return 0;
  if(LANG === 'zh') return t.replace(/\\s/g, '').length;
  return t.split(/\\s+/).length;
}
function renderEditor(){
  const note = activeNote();
  const emptyEl = $('#editor-empty');
  const bodyEl = $('#editor-body');
  if(!note){
    emptyEl.hidden = false;
    bodyEl.hidden = true;
    return;
  }
  emptyEl.hidden = true;
  bodyEl.hidden = false;
  $('#note-title').value = note.title || '';
  if(HAS_TAGS && $('#note-tag')) $('#note-tag').value = note.tag || '';
  $('#note-body').value = note.body || '';
  $('#note-body').hidden = previewMode;
  $('#note-preview').hidden = !previewMode;
  if(previewMode) $('#note-preview').innerHTML = mdToHtml(note.body);
  $('#toggle-preview').textContent = previewMode ? STR.edit : STR.preview;
  $('#note-meta').textContent = STR.savedAt + ' ' + relTime(note.updatedAt || Date.now());
  $('#note-count').textContent = wordCount(note.body) + ' ' + STR.words;
}
function render(){
  ensureData();
  renderTags();
  renderList();
  renderEditor();
}
function commit(immediate){
  clearTimeout(saveTimer);
  if(immediate) saveData(data);
  else saveTimer = setTimeout(function(){ saveData(data); }, 250);
}
function selectNote(id){
  data.activeId = id;
  previewMode = false;
  saveData(data);
  render();
}

$('#new-note').addEventListener('click', function(){
  const note = { id: uid(), title: '', body: '', tag: tagFilter || '', updatedAt: Date.now() };
  data.notes.unshift(note);
  data.activeId = note.id;
  query = '';
  if(HAS_SEARCH && $('#note-search')) $('#note-search').value = '';
  previewMode = false;
  saveData(data);
  render();
  $('#note-title').focus();
});

$('#note-list').addEventListener('click', function(e){
  const el = e.target.closest('.note-item');
  if(el) selectNote(el.getAttribute('data-id'));
});
if(HAS_TAGS){
  const tf = $('#tag-filter');
  if(tf) tf.addEventListener('click', function(e){
    const btn = e.target.closest('button');
    if(!btn) return;
    tagFilter = btn.getAttribute('data-tag') || '';
    renderTags();
    renderList();
  });
}
if(HAS_SEARCH){
  const s = $('#note-search');
  if(s) s.addEventListener('input', function(){ query = s.value; renderList(); });
}
$('#note-title').addEventListener('input', function(){
  const note = activeNote(); if(!note) return;
  note.title = this.value;
  note.updatedAt = Date.now();
  commit();
  renderList();
  $('#note-meta').textContent = STR.savedAt + ' ' + relTime(note.updatedAt);
});
if(HAS_TAGS){
  const tg = $('#note-tag');
  if(tg) tg.addEventListener('input', function(){
    const note = activeNote(); if(!note) return;
    note.tag = this.value.trim();
    note.updatedAt = Date.now();
    commit();
    renderTags();
    renderList();
  });
}
$('#note-body').addEventListener('input', function(){
  const note = activeNote(); if(!note) return;
  note.body = this.value;
  note.updatedAt = Date.now();
  commit();
  renderList();
  $('#note-meta').textContent = STR.savedAt + ' ' + relTime(note.updatedAt);
  $('#note-count').textContent = wordCount(note.body) + ' ' + STR.words;
  if(previewMode) $('#note-preview').innerHTML = mdToHtml(note.body);
});
$('#toggle-preview').addEventListener('click', function(){
  previewMode = !previewMode;
  renderEditor();
});
$('#delete-note').addEventListener('click', function(){
  const note = activeNote(); if(!note) return;
  if(!window.confirm(STR.delConfirm)) return;
  data.notes = data.notes.filter(function(n){ return n.id !== note.id; });
  data.activeId = data.notes.length ? data.notes[0].id : null;
  previewMode = false;
  saveData(data);
  render();
});

initChrome(function(){
  data = SEED ? makeSeed() : { notes: [], activeId: null };
  query = ''; tagFilter = ''; previewMode = false;
  if(HAS_SEARCH && $('#note-search')) $('#note-search').value = '';
  saveData(data);
  render();
});
render();
`;

  return { body, css: css + appFootCss(), js };
}
