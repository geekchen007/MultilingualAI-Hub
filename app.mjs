import { categories, selectItems, safeUrl, toBibtex } from './core.mjs';

const $ = selector => document.querySelector(selector);
const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  asr: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',
  tts: '<path d="M3 9h4l5-5v16l-5-5H3V9ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
  omni: '<path d="M3 8v8M7 4v16M11 8v8M15 2v20M19 6v12M23 9v6"/>',
  speech: '<path d="M4 4h16v12H9l-5 4V4Z"/><path d="M8 8v4M12 6v8M16 8v4"/>',
  text: '<path d="M3 5h12M9 2v3M6 5c0 6 5 10 7 11M13 5c0 6-5 10-9 12M14 21l4-10 4 10M15 18h6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',
  save: '<path d="M6 3h12v19l-6-4-6 4V3Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  code: '<path d="m8 5-6 7 6 7M16 5l6 7-6 7M14 3l-4 18"/>',
  book: '<path d="M12 5c-3-2-7-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1Zm0 0v15"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.book}</svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/gu, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const external = (url, text) => safeUrl(url) ? `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${text}</a>` : '';
const types = { all: '全部', paper: '论文', project: '开源项目', news: '技术动态' };
const views = { overview: '总览', papers: '论文', projects: '开源项目', news: '技术动态' };
const viewKinds = { papers: 'paper', projects: 'project', news: 'news' };
const state = { view: 'overview', category: 'all', query: '', type: 'all', sort: 'newest', codeOnly: false, collection: 'all' };
let content;
let saved = [];
let currentItems = [];
let storageAvailable = true;
let toastTimer;
try {
  const stored = JSON.parse(localStorage.getItem('lingua-saved-v1') || '[]');
  saved = Array.isArray(stored) ? stored.filter(x => typeof x === 'string') : [];
} catch { storageAvailable = false; }

function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3000);
}

function saveItem(id) {
  saved = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id];
  try { localStorage.setItem('lingua-saved-v1', JSON.stringify(saved)); }
  catch { storageAvailable = false; }
  const button = document.activeElement?.closest('[data-save]');
  render();
  if (button) [...document.querySelectorAll('[data-save]')].find(x => x.dataset.save === id)?.focus();
  toast(storageAvailable ? (saved.includes(id) ? '已加入收藏' : '已移除收藏') : '浏览器存储不可用，收藏仅在本次打开时保留');
}

function categoryTag(id) {
  const category = categories.find(item => item.id === id);
  return category ? `<span class="category-tag" style="--category-color:${category.color}">${esc(category.name)}</span>` : '';
}

function counts(id) { return content.items.filter(item => item.categories.includes(id) && item.kind !== 'project').length; }

function renderNavigation() {
  $('#top-nav').innerHTML = Object.entries(views).map(([id, name]) => `<a href="#${id}" class="${state.view === id ? 'active' : ''}" ${state.view === id ? 'aria-current="page"' : ''}>${name}</a>`).join('');
  $('#category-nav').innerHTML = [{ id: 'all', name: '全部方向', color: '#2563eb' }, ...categories].map(category => `<button class="category-button ${state.category === category.id ? 'active' : ''}" data-category="${category.id}" aria-pressed="${state.category === category.id}"><span class="category-icon" style="--category-color:${category.color}">${icon(category.id === 'all' ? 'grid' : category.id)}</span>${category.id === 'omni' ? '全双工 OMNI' : esc(category.name)}<span class="nav-count">${category.id === 'all' ? content.items.filter(x => x.kind !== 'project').length : counts(category.id)}</span></button>`).join('');
  $('#saved-nav').innerHTML = `${icon('save')}<span>我的收藏</span><span>${content.items.filter(x => saved.includes(x.id)).length}</span>`;
  $('#saved-nav').classList.toggle('active', state.view === 'saved');
  $('#saved-nav').setAttribute('aria-pressed', String(state.view === 'saved'));
  $('#saved-count').textContent = content.items.filter(x => saved.includes(x.id)).length;
}

function renderHero() {
  const overview = state.view === 'overview' && state.category === 'all';
  $('#signal-panel').hidden = !overview;
  $('#direction-grid').hidden = state.view !== 'overview';
  const titles = { overview: '跨越语言，追踪智能', papers: '让每一次阅读，都有方向', projects: '从研究线索，走向开源实践', news: '关注多语言智能的新进展', saved: '把值得读的，留在这里' };
  const category = categories.find(item => item.id === state.category);
  $('#page-title').innerHTML = `${esc(category ? category.name : titles[state.view])}<span>。</span>`;
  $('#page-description').textContent = category ? category.description : state.view === 'saved' ? '你的阅读清单，保存在当前浏览器中。' : '从语音到视觉，连接多语言智能的研究与实践。';
  $('#direction-grid').innerHTML = categories.map(category => `<button class="direction-card ${state.category === category.id ? 'active' : ''}" style="--category-color:${category.color}" data-category="${category.id}" aria-pressed="${state.category === category.id}"><div class="direction-top">${icon(category.id)}<span class="direction-code">${category.short}</span></div><h3>${category.id === 'omni' ? '全双工 OMNI' : esc(category.name)}</h3><p>${counts(category.id)} 条研究线索</p></button>`).join('');
}

function card(item) {
  const isSaved = saved.includes(item.id);
  const date = item.date ? `${item.dateType === 'archive' ? '归档 ' : ''}${item.date}` : item.publicationYear ? `${item.publicationYear} · 月日未提供` : '发表日期未提供';
  return `<article class="item-card">
    <button class="icon-button save-button ${isSaved ? 'saved' : ''}" data-save="${esc(item.id)}" aria-label="${isSaved ? '取消收藏' : '收藏'}：${esc(item.title)}" aria-pressed="${isSaved}">${icon('save')}</button>
    <div class="item-meta"><span class="kind-label">${types[item.kind]}</span>${item.collection === 'local' ? '<span class="metadata-tag">本地阅读 · 元数据已核对</span>' : ''}${item.categories.map(categoryTag).join('')}<time class="item-date" ${item.date ? `datetime="${item.date}"` : ''}>${date}</time></div>
    <h3 class="item-title">${external(item.url, esc(item.kind === 'project' ? item.repository : item.title))}</h3>
    <p class="item-summary">${esc(item.summary)}</p>
    <div class="item-bottom"><span class="item-source" title="${esc(item.source)}">${esc(item.kind === 'project' ? '关联论文代码 · 许可待查' : item.venue || item.source)}</span><div class="item-actions">${item.codeUrl ? external(item.codeUrl, `${icon('code')}代码`) : ''}<button data-detail="${esc(item.id)}">${icon('book')}详情</button>${item.kind === 'paper' ? `<button data-cite="${esc(item.id)}">引用</button>` : external(item.url, '原文')}</div></div>
  </article>`;
}

function renderResults() {
  const kind = viewKinds[state.view] || (state.type !== 'all' ? state.type : undefined);
  currentItems = selectItems(content.items, { ...state, kind, savedOnly: state.view === 'saved', saved });
  $('#result-count').textContent = currentItems.length;
  $('#section-title').textContent = state.view === 'saved' ? '我的收藏' : state.view === 'overview' ? '研究情报' : views[state.view];
  $('#type-tabs').innerHTML = Object.entries(types).map(([id, label]) => `<button class="type-tab ${state.type === id ? 'active' : ''}" data-type="${id}" aria-pressed="${state.type === id}">${label}</button>`).join('');
  $('#type-tabs').hidden = Boolean(viewKinds[state.view]);
  const category = categories.find(item => item.id === state.category);
  $('#active-filter').innerHTML = category ? `<div class="filter-chip">${category.name}<button data-category="all" aria-label="清除业务方向筛选">${icon('close')}</button></div>` : '';
  $('#export-button').disabled = !currentItems.length;
  $('#item-list').innerHTML = currentItems.length ? currentItems.map(card).join('') : `<div class="empty-state">${icon(state.view === 'saved' ? 'save' : 'search')}<h3>${state.view === 'saved' && !saved.length ? '还没有收藏的研究线索' : '暂无匹配的归档内容'}</h3><p>${state.view === 'saved' && !saved.length ? '在论文或项目卡片上点击收藏图标，即可建立自己的阅读清单。' : '试试其他关键词或放宽筛选；当前方向也可能尚无本地收录。'}</p><button id="reset-filters">${state.view === 'saved' && !saved.length ? '浏览研究情报' : '清除筛选'}</button></div>`;
}

function render() {
  if (!content) return;
  renderNavigation();
  renderHero();
  renderResults();
}

function openDetail(item) {
  $('#dialog-content').innerHTML = `<div>${item.categories.map(categoryTag).join(' ')}</div><h2 class="dialog-title" id="dialog-title">${esc(item.title)}</h2>${item.titleEn && item.titleEn !== item.title ? `<p class="eyebrow">${esc(item.titleEn)}</p>` : ''}<p class="dialog-summary">${esc(item.summary)}</p><dl class="dialog-fields"><dt>内容类型</dt><dd>${types[item.kind]}</dd><dt>日期语义</dt><dd>${item.date ? `${esc(item.date)} · ${item.dateType === 'archive' ? '日报归档日期' : esc(item.dateType || '原归档日期')}` : '原归档未提供发表日期'}</dd><dt>推荐归档</dt><dd>${esc(item.archivedOn)}</dd><dt>作者 / 来源</dt><dd>${esc(item.authors?.join('、') || item.source)}</dd><dt>出处文件</dt><dd>${esc(item.sourceFile)}</dd>${item.kind === 'project' ? `<dt>项目许可</dt><dd>${esc(item.license)}，请在代码仓库中确认。</dd><dt>关联论文</dt><dd>${external(item.paperUrl, esc(item.relatedTitle))}</dd>` : ''}<dt>数据来源</dt><dd>${esc(item.source)}。${item.metadataStatus === 'verified' ? '题名、作者与日期已核对官方元数据；不代表结论已验证。' : '归档内容，未单独联网核验。'}</dd>${item.metadataStatus === 'verified' ? `<dt>元数据来源</dt><dd>${external(item.metadataUrl, '官方论文页面')} · ${esc(item.verifiedAt?.slice(0, 10))}</dd>` : ''}</dl><div class="dialog-actions">${external(item.url, '<span class="primary-button">查看原文</span>')}${item.codeUrl ? external(item.codeUrl, '<span class="secondary-button">打开代码仓库</span>') : ''}${item.kind === 'paper' ? `<button class="secondary-button" data-cite="${esc(item.id)}">复制 BibTeX</button>` : ''}<button class="secondary-button" data-save="${esc(item.id)}">${saved.includes(item.id) ? '取消收藏' : '加入收藏'}</button></div>`;
  if (!$('#detail-dialog').open) $('#detail-dialog').showModal();
}

function about() {
  $('#dialog-content').innerHTML = `<h2 class="dialog-title" id="dialog-title">关于 LinguaScope</h2><div class="about-copy"><p>一个聚焦多语言智能的本地情报站，整理多语言 ASR、多语言 TTS、流式全双工 OMNI、语音翻译、文本翻译和图像翻译六类研究方向。</p><p>当前收录 ${content.items.filter(x => x.kind === 'paper').length} 篇论文、${content.items.filter(x => x.kind === 'project').length} 个关联代码仓库及 ${content.items.filter(x => x.kind === 'news').length} 条动态。关联代码仓库从论文元数据提取，不代表独立项目评测。</p><p>数据包含 ${external(content.sourceUrl, 'Multimodal AI HOT')} 归档与本地 Codex / 论文笔记引用。本地导入论文已核对官方题名、作者和日期，分类来自论文题名与摘要；Hub 原始条目保留其核验状态。此次本地导入 ${content.localImport?.importedPapers || 0} 篇论文；不代表已访问 ChatGPT 云端全部历史。</p><p>原站导读与文字采用 CC BY-NC 4.0，保留署名，限非商业使用。原论文、项目及报道仍按各自许可使用。参见 <a href="./data/SOURCE-LICENSE.txt" target="_blank" rel="noopener">来源许可</a>与<a href="./data/SOURCE-NOTICE.md" target="_blank" rel="noopener">来源说明</a>。</p><p>收藏仅保存在当前浏览器，可通过“导出结果”备份收藏列表。刷新归档：运行 <code>npm run import:data</code>；重新扫描本地阅读记录：运行 <code>npm run import:history</code>。聊天全文与本地完整路径不导入页面。</p></div>`;
  $('#detail-dialog').showModal();
}

function navigate() {
  const view = location.hash.slice(1);
  state.view = Object.hasOwn(views, view) || view === 'saved' ? view : 'overview';
  state.type = 'all';
  $('#sidebar').classList.remove('open');
  $('#menu-toggle').setAttribute('aria-expanded', 'false');
  render();
}

async function copyCitation(item) {
  const citation = toBibtex(item);
  try { await navigator.clipboard.writeText(citation); toast('已复制 BibTeX 引用'); }
  catch { download(citation, 'citation.bib', 'text/plain'); toast('剪贴板不可用，已下载引用文件'); }
}

function download(text, name, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.addEventListener('click', event => {
  if (!content) return;
  const category = event.target.closest('[data-category]');
  if (category) {
    state.category = category.dataset.category;
    $('#sidebar').classList.remove('open');
    $('#menu-toggle').setAttribute('aria-expanded', 'false');
    render();
    return;
  }
  const type = event.target.closest('[data-type]');
  if (type) { state.type = type.dataset.type; renderResults(); return; }
  const save = event.target.closest('[data-save]');
  if (save) {
    saveItem(save.dataset.save);
    if ($('#detail-dialog').open) openDetail(content.items.find(x => x.id === save.dataset.save));
    return;
  }
  const detail = event.target.closest('[data-detail]');
  if (detail) { openDetail(content.items.find(x => x.id === detail.dataset.detail)); return; }
  const cite = event.target.closest('[data-cite]');
  if (cite) { copyCitation(content.items.find(x => x.id === cite.dataset.cite)); return; }
  if (event.target.closest('#reset-filters')) {
    state.category = 'all'; state.query = ''; state.type = 'all'; state.codeOnly = false; state.collection = 'all'; $('#collection').value = 'all';
    $('#search').value = ''; $('#code-only').checked = false;
    if (state.view === 'saved' && !saved.length) location.hash = 'overview';
    render();
  }
});
$('#search').addEventListener('input', event => { state.query = event.target.value; if (content) renderResults(); });
$('#collection').addEventListener('change', event => { state.collection = event.target.value; if (content) renderResults(); });
$('#sort').addEventListener('change', event => { state.sort = event.target.value; if (content) renderResults(); });
$('#code-only').addEventListener('change', event => { state.codeOnly = event.target.checked; if (content) renderResults(); });
$('#saved-nav').onclick = $('#open-saved').onclick = () => { location.hash = 'saved'; };
$('#about-button').onclick = $('#source-button').onclick = () => { if (content) about(); };
$('#close-dialog').onclick = () => $('#detail-dialog').close();
$('#detail-dialog').addEventListener('click', event => {
  if (event.target !== $('#detail-dialog')) return;
  const box = $('#detail-dialog').getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) $('#detail-dialog').close();
});
$('#menu-toggle').onclick = () => {
  const open = $('#sidebar').classList.toggle('open');
  $('#menu-toggle').setAttribute('aria-expanded', String(open));
};
$('#export-button').onclick = () => {
  download(JSON.stringify({ source: content.source, sourceUrl: content.sourceUrl, archiveThrough: content.archiveThrough, exportedAt: new Date().toISOString(), items: currentItems }, null, 2), `lingua-${state.view}.json`, 'application/json');
  toast(`已导出 ${currentItems.length} 条结果`);
};
document.addEventListener('keydown', event => {
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !$('#detail-dialog').open) { event.preventDefault(); $('#search').focus(); }
  if (event.key === 'Escape') { $('#sidebar').classList.remove('open'); $('#menu-toggle').setAttribute('aria-expanded', 'false'); }
});
window.addEventListener('hashchange', navigate);
$('#search-icon').innerHTML = icon('search');
$('#reading-icon').innerHTML = icon('book');
$('#menu-toggle').innerHTML = icon('menu');
$('#close-dialog').innerHTML = icon('close');
$('#wave-line').innerHTML = Array.from({ length: 47 }, (_, index) => `<i style="--height:${8 + Math.round(Math.abs(Math.sin(index * 1.2) * Math.cos(index * .38)) * 32)}px"></i>`).join('');

try {
  const response = await fetch('./data/content.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  content = await response.json();
  if (!Array.isArray(content.items)) throw new Error('归档结构无效');
  $('#snapshot').innerHTML = `本地资料库<b>${esc((content.generatedAt || content.archiveThrough).slice(0, 10))} 更新 · ${content.localImport?.importedPapers || 0} 篇本地论文</b>`;
  const max = Math.max(1, ...categories.map(category => counts(category.id)));
  $('#coverage').innerHTML = categories.map(category => `<div class="coverage-row"><div class="coverage-label"><span>${category.id === 'omni' ? '全双工 OMNI' : category.name}</span><strong>${counts(category.id)}</strong></div><div class="coverage-bar" style="--category-color:${category.color}"><i style="width:${counts(category.id) / max * 100}%"></i></div></div>`).join('');
  navigate();
} catch (error) {
  $('#item-list').innerHTML = `<div class="empty-state"><h3>无法读取本地归档</h3><p>请通过项目目录中的 npm start 启动网站，再访问终端显示的本地地址。若数据文件缺失，运行 npm run import:data。</p></div>`;
  $('#snapshot').textContent = '归档读取失败';
  $('#export-button').disabled = true;
  console.error('归档加载失败', error);
}


